import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { REPO_ROOT, SRC_ROOT, posixRel, readText, walk } from './helpers/source-files'

const RENDERER_SRC = join(SRC_ROOT, 'renderer/src')
const CARDS_SRC = join(SRC_ROOT, 'cards-collection')
const SCRAPPING_SRC = join(SRC_ROOT, 'All-Scrapping')
const TOKENS_CSS = join(RENDERER_SRC, 'styles/00-tokens/tokens.css')
const ALIASES_CSS = join(RENDERER_SRC, 'styles/00-tokens/aliases.css')

const RAW_COLOR_RE = /(?<!&)#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/
const BANNED_NAMED_COLOR_RE =
  /(?:^|[;{])\s*(?:color|background|background-color|border|border-color|fill|stroke)\s*:\s*(?:red|blue|green|black|white|gray|grey|orange|purple|yellow)\b/i
const TSX_ICON_ALLOWLIST = new Set([
  'src/renderer/src/components/AppIcon.tsx',
  'src/renderer/src/components/XomniLogo.tsx',
  'src/renderer/src/components/common/ShellIcons.tsx',
  'src/All-Scrapping/suites-collection/full-control/slack/renderer/slack-manifest.ts'
])
const BANNED_INLINE_COLOR_PROPS = new Set([
  'color', 'background', 'backgroundColor', 'border', 'borderColor',
  'borderTop', 'borderBottom', 'borderLeft', 'borderRight',
  'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'borderRightColor',
  'outline', 'outlineColor', 'fill', 'stroke', 'boxShadow', 'textShadow', 'accentColor'
])

const stripCssComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')

function unwrapExpr(expr: ts.Expression | undefined): ts.Expression | undefined {
  while (
    expr &&
    (ts.isAsExpression(expr) ||
      ts.isTypeAssertionExpression(expr) ||
      ts.isParenthesizedExpression(expr) ||
      ts.isSatisfiesExpression(expr) ||
      ts.isNonNullExpression(expr))
  ) {
    expr = expr.expression
  }
  return expr
}

function getPropNameText(name: ts.PropertyName | undefined): string | undefined {
  if (!name) return undefined
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNoSubstitutionTemplateLiteral(name)) {
    return name.text
  }
  if (ts.isComputedPropertyName(name)) {
    const inner = unwrapExpr(name.expression)
    if (inner && (ts.isStringLiteral(inner) || ts.isNoSubstitutionTemplateLiteral(inner))) {
      return inner.text
    }
  }
  return undefined
}

type FnNode = ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration

function findInlineColorPropsInSource(src: string, fileName = 'inline-check.tsx'): string[] {
  if (!src.includes('style=')) return []
  const sf = ts.createSourceFile(fileName, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const varInits = new Map<string, ts.Expression[]>()
  const fnNodes = new Map<string, FnNode[]>()
  const localStyleFunctions = new Map<string, string[]>()

  const pushMap = <T,>(map: Map<string, T[]>, key: string, value: T): void => {
    const list = map.get(key)
    if (list) list.push(value)
    else map.set(key, [value])
  }

  const indexLocals = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const init = unwrapExpr(node.initializer)
      if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
        pushMap(fnNodes, node.name.text, init)
      } else if (init) {
        pushMap(varInits, node.name.text, init)
      }
    } else if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      pushMap(fnNodes, node.name.text, node)
    }
    ts.forEachChild(node, indexLocals)
  }
  indexLocals(sf)

  const collectObjectColorProps = (
    obj: ts.ObjectLiteralExpression,
    fnStack: Set<string>,
    varStack: Set<string>
  ): string[] => {
    const hits: string[] = []
    for (const prop of obj.properties) {
      if (ts.isPropertyAssignment(prop) || ts.isShorthandPropertyAssignment(prop)) {
        const key = getPropNameText(prop.name)
        if (key && BANNED_INLINE_COLOR_PROPS.has(key)) hits.push(key)
      } else if (ts.isSpreadAssignment(prop)) {
        hits.push(...resolveExpr(prop.expression, fnStack, varStack))
      }
    }
    return hits
  }

  const resolveLookup = (
    targetExpr: ts.Expression,
    keyName: string | undefined,
    fnStack: Set<string>,
    varStack: Set<string>
  ): string[] => {
    const u = unwrapExpr(targetExpr)
    if (!u) return []
    if (ts.isObjectLiteralExpression(u)) {
      const hits: string[] = []
      for (const prop of u.properties) {
        if (ts.isPropertyAssignment(prop)) {
          const k = getPropNameText(prop.name)
          if (!keyName || k === keyName) hits.push(...resolveExpr(prop.initializer, fnStack, varStack))
        } else if (ts.isSpreadAssignment(prop)) {
          hits.push(...resolveLookup(prop.expression, keyName, fnStack, varStack))
        }
      }
      return hits
    }
    if (ts.isIdentifier(u) && varInits.has(u.text) && !varStack.has(u.text)) {
      varStack.add(u.text)
      const hits: string[] = []
      for (const init of varInits.get(u.text) ?? []) {
        hits.push(...resolveLookup(init, keyName, fnStack, varStack))
      }
      varStack.delete(u.text)
      return hits
    }
    return []
  }

  const resolveExpr = (expr: ts.Expression | undefined, fnStack: Set<string>, varStack: Set<string>): string[] => {
    const u = unwrapExpr(expr)
    if (!u) return []
    if (ts.isObjectLiteralExpression(u)) return collectObjectColorProps(u, fnStack, varStack)
    if (ts.isIdentifier(u)) {
      if (!varInits.has(u.text) || varStack.has(u.text)) return []
      varStack.add(u.text)
      const hits: string[] = []
      for (const init of varInits.get(u.text) ?? []) {
        hits.push(...resolveExpr(init, fnStack, varStack))
      }
      varStack.delete(u.text)
      return hits
    }
    if (ts.isConditionalExpression(u)) {
      return [...resolveExpr(u.whenTrue, fnStack, varStack), ...resolveExpr(u.whenFalse, fnStack, varStack)]
    }
    if (ts.isBinaryExpression(u)) {
      return [...resolveExpr(u.left, fnStack, varStack), ...resolveExpr(u.right, fnStack, varStack)]
    }
    if (ts.isCallExpression(u)) {
      const callee = unwrapExpr(u.expression)
      if (!callee) return []
      if (ts.isIdentifier(callee)) return resolveFn(callee.text, fnStack, varStack)
      if (ts.isPropertyAccessExpression(callee)) {
        if (ts.isIdentifier(callee.expression) && callee.expression.text === 'Object' && callee.name.text === 'assign') {
          return u.arguments.flatMap((arg) => resolveExpr(arg, fnStack, varStack))
        }
        return resolveFn(callee.name.text, fnStack, varStack)
      }
      if (ts.isArrowFunction(callee) || ts.isFunctionExpression(callee)) {
        return collectFnColorProps(callee, fnStack, varStack)
      }
    }
    if (ts.isPropertyAccessExpression(u)) {
      return resolveLookup(u.expression, u.name.text, fnStack, varStack)
    }
    if (ts.isElementAccessExpression(u)) {
      const arg = unwrapExpr(u.argumentExpression)
      const key = arg && (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) ? arg.text : undefined
      return resolveLookup(u.expression, key, fnStack, varStack)
    }
    return []
  }

  const collectFnColorProps = (fn: FnNode, fnStack: Set<string>, varStack: Set<string>): string[] => {
    if (ts.isArrowFunction(fn) && !ts.isBlock(fn.body)) {
      return resolveExpr(fn.body, fnStack, varStack)
    }
    if (!fn.body) return []
    const fnHits: string[] = []
    const walkBody = (node: ts.Node): void => {
      if (ts.isFunctionLike(node) && node !== fn) return
      if (ts.isReturnStatement(node)) {
        fnHits.push(...resolveExpr(node.expression, fnStack, varStack))
        return
      }
      ts.forEachChild(node, walkBody)
    }
    walkBody(fn.body)
    return fnHits
  }

  const resolveFn = (name: string, fnStack: Set<string>, varStack: Set<string>): string[] => {
    if (localStyleFunctions.has(name)) return localStyleFunctions.get(name) ?? []
    if (fnStack.has(name)) return []
    const list = fnNodes.get(name)
    if (!list) return []
    fnStack.add(name)
    const found: string[] = []
    for (const fn of list) found.push(...collectFnColorProps(fn, fnStack, varStack))
    fnStack.delete(name)
    localStyleFunctions.set(name, found)
    return found
  }

  const hits: string[] = []
  const visit = (node: ts.Node): void => {
    if (
      ts.isJsxAttribute(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'style' &&
      node.initializer &&
      ts.isJsxExpression(node.initializer)
    ) {
      hits.push(...resolveExpr(node.initializer.expression, new Set(), new Set()))
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return [...new Set(hits)]
}

function findInlineColorProps(abs: string): string[] {
  return findInlineColorPropsInSource(readText(abs), abs)
}

describe('design token guardrails (T-30)', () => {
  it('removes legacy aliases.css completely', () => {
    expect(existsSync(ALIASES_CSS)).toBe(false)
  })

  it('bans hardcoded hex, rgb/hsl, and raw named colors in non-token CSS', () => {
    const cssFiles = walk(join(RENDERER_SRC, 'styles'), (n) => n.endsWith('.css')).filter(
      (abs) => abs !== TOKENS_CSS
    )
    const violations: string[] = []
    for (const abs of cssFiles) {
      const clean = stripCssComments(readText(abs))
      if (RAW_COLOR_RE.test(clean) || BANNED_NAMED_COLOR_RE.test(clean)) {
        violations.push(posixRel(abs))
      }
    }
    expect(violations).toEqual([])
  })

  it('bans hardcoded hex and rgb/hsl literals across renderer, cards-collection, and All-Scrapping TS/TSX/CSS', () => {
    const allFiles = [
      ...walk(RENDERER_SRC, (n) => n.endsWith('.tsx') || n.endsWith('.ts')),
      ...walk(CARDS_SRC, (n) => n.endsWith('.tsx') || n.endsWith('.ts') || n.endsWith('.css')),
      ...walk(SCRAPPING_SRC, (n) => n.endsWith('.tsx') || n.endsWith('.ts') || n.endsWith('.css'))
    ].filter((abs) => !TSX_ICON_ALLOWLIST.has(posixRel(abs)))
    const violations: string[] = []
    for (const abs of allFiles) {
      if (RAW_COLOR_RE.test(readText(abs))) violations.push(posixRel(abs))
    }
    expect(violations).toEqual([])
  })

  it('bans inline style color/background/border/boxShadow props (including spreads, local objects, and style-builder helpers) across renderer TSX', () => {
    const violations: string[] = []
    for (const abs of walk(RENDERER_SRC, (n) => n.endsWith('.tsx'))) {
      const hits = findInlineColorProps(abs)
      if (hits.length > 0) violations.push(`${posixRel(abs)}: ${hits.join(', ')}`)
    }
    expect(violations).toEqual([])
  })

  it('detects inline color props emitted via local arrow, function expression, and function declaration helpers', () => {
    const arrowSample = `
      const pill = (on: boolean) => ({ background: on ? 'var(--accent)' : 'transparent', color: 'var(--text)' })
      export const A = () => <button style={pill(true)} />
    `
    const fnDeclSample = `
      function box(c: string) { if (c) return { border: '1px solid var(--border)' }; return { padding: 4 } }
      export const B = () => <div style={box('x')} />
    `
    const fnExprSample = `
      const mk = function() { return { boxShadow: 'var(--shadow-sm)' } }
      export const C = () => <span style={mk()} />
    `
    const varCallSample = `
      const mk = () => ({ outline: '1px solid var(--accent)' })
      export const D = () => { const s = mk(); return <div style={s} /> }
    `
    expect(findInlineColorPropsInSource(arrowSample)).toEqual(['background', 'color'])
    expect(findInlineColorPropsInSource(fnDeclSample)).toEqual(['border'])
    expect(findInlineColorPropsInSource(fnExprSample)).toEqual(['boxShadow'])
    expect(findInlineColorPropsInSource(varCallSample)).toEqual(['outline'])
  })

  it('detects spread-of-call, string/computed keys, shadowed names, satisfies, lookup maps, and Object.assign bypasses', () => {
    const spreadCallSample = `
      const base = () => ({ background: 'var(--bg)' })
      export const A = () => <div style={{ ...base(), padding: 4 }} />
    `
    const stringKeySample = `
      export const B = () => <div style={{ 'color': 'var(--text)', ['borderColor']: 'var(--border)' }} />
    `
    const shadowedNameSample = `
      export const C1 = () => { const mk = () => ({ fill: 'var(--accent)' }); return <svg style={mk()} /> }
      export const C2 = () => { const mk = () => ({ padding: 4 }); return <div style={mk()} /> }
    `
    const satisfiesAndMapSample = `
      const MAP = { warn: { color: 'var(--warning)' } satisfies Record<string, string>, ok: { padding: 4 } }
      export const D = ({ k }: { k: 'warn' | 'ok' }) => <span style={MAP[k]} />
    `
    const assignSample = `
      export const E = () => <div style={Object.assign({}, { stroke: 'var(--accent)' })} />
    `
    expect(findInlineColorPropsInSource(spreadCallSample)).toEqual(['background'])
    expect(findInlineColorPropsInSource(stringKeySample)).toEqual(['color', 'borderColor'])
    expect(findInlineColorPropsInSource(shadowedNameSample)).toEqual(['fill'])
    expect(findInlineColorPropsInSource(satisfiesAndMapSample)).toEqual(['color'])
    expect(findInlineColorPropsInSource(assignSample)).toEqual(['stroke'])
  })

  it('passes CSS custom-property resolution and light/dark WCAG contrast checks', () => {
    const out1 = execFileSync('node', [join(REPO_ROOT, 'scripts/check-aliases.mjs')], {
      cwd: REPO_ROOT,
      encoding: 'utf8'
    })
    const out2 = execFileSync(
      'node',
      [join(REPO_ROOT, 'scripts/contrast-check.mjs'), TOKENS_CSS],
      { cwd: REPO_ROOT, encoding: 'utf8' }
    )
    expect(out1).toContain('All required CSS variables have definitions.')
    expect(out2).toContain('All contrast pairs pass in light and dark.')
  })
})
