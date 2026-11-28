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
  while (expr && (ts.isAsExpression(expr) || ts.isTypeAssertionExpression(expr) || ts.isParenthesizedExpression(expr))) {
    expr = expr.expression
  }
  return expr
}

function collectObjectColorProps(obj: ts.ObjectLiteralExpression, localMap: Map<string, string[]>): string[] {
  const hits: string[] = []
  for (const prop of obj.properties) {
    if ((ts.isPropertyAssignment(prop) || ts.isShorthandPropertyAssignment(prop)) && ts.isIdentifier(prop.name)) {
      if (BANNED_INLINE_COLOR_PROPS.has(prop.name.text)) hits.push(prop.name.text)
    } else if (ts.isSpreadAssignment(prop)) {
      const spreadTarget = unwrapExpr(prop.expression)
      if (spreadTarget && ts.isIdentifier(spreadTarget) && localMap.has(spreadTarget.text)) {
        hits.push(...(localMap.get(spreadTarget.text) ?? []))
      }
    }
  }
  return hits
}

function findInlineColorProps(abs: string): string[] {
  const src = readText(abs)
  if (!src.includes('style=')) return []
  const sf = ts.createSourceFile(abs, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const localStyleObjects = new Map<string, string[]>()

  const indexLocals = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const init = unwrapExpr(node.initializer)
      if (init && ts.isObjectLiteralExpression(init)) {
        const props = collectObjectColorProps(init, localStyleObjects)
        if (props.length > 0) localStyleObjects.set(node.name.text, props)
      }
    }
    ts.forEachChild(node, indexLocals)
  }
  indexLocals(sf)

  const hits: string[] = []
  const inspectExpr = (expr: ts.Expression | undefined): void => {
    const u = unwrapExpr(expr)
    if (!u) return
    if (ts.isObjectLiteralExpression(u)) {
      hits.push(...collectObjectColorProps(u, localStyleObjects))
    } else if (ts.isIdentifier(u) && localStyleObjects.has(u.text)) {
      hits.push(...(localStyleObjects.get(u.text) ?? []))
    } else if (ts.isConditionalExpression(u)) {
      inspectExpr(u.whenTrue)
      inspectExpr(u.whenFalse)
    }
  }

  const visit = (node: ts.Node): void => {
    if (
      ts.isJsxAttribute(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'style' &&
      node.initializer &&
      ts.isJsxExpression(node.initializer)
    ) {
      inspectExpr(node.initializer.expression)
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return [...new Set(hits)]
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

  it('bans inline style color/background/border/boxShadow props (including spreads and local objects) across renderer TSX', () => {
    const violations: string[] = []
    for (const abs of walk(RENDERER_SRC, (n) => n.endsWith('.tsx'))) {
      const hits = findInlineColorProps(abs)
      if (hits.length > 0) violations.push(`${posixRel(abs)}: ${hits.join(', ')}`)
    }
    expect(violations).toEqual([])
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
