import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { REPO_ROOT, SRC_ROOT, posixRel, readText, walk } from './helpers/source-files'

const RENDERER_SRC = join(SRC_ROOT, 'renderer/src')
const TOKENS_CSS = join(RENDERER_SRC, 'styles/00-tokens/tokens.css')
const ALIASES_CSS = join(RENDERER_SRC, 'styles/00-tokens/aliases.css')

const RAW_COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/
const BANNED_NAMED_COLOR_RE =
  /(?:^|[;{])\s*(?:color|background|background-color|border|border-color|fill|stroke)\s*:\s*(?:red|blue|green|black|white|gray|grey|orange|purple|yellow)\b/i
const TSX_ICON_ALLOWLIST = new Set([
  'src/renderer/src/components/AppIcon.tsx',
  'src/renderer/src/components/XomniLogo.tsx',
  'src/renderer/src/components/common/ShellIcons.tsx'
])
const TS_COLOR_ALLOWLIST = new Set([
  'src/renderer/src/lib/profile-avatar.ts'
])
const BANNED_INLINE_COLOR_PROPS = new Set([
  'color', 'background', 'backgroundColor', 'border', 'borderColor',
  'borderTop', 'borderBottom', 'borderLeft', 'borderRight',
  'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'borderRightColor',
  'outlineColor', 'boxShadow', 'textShadow', 'accentColor'
])

const stripCssComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '')

function findInlineColorProps(abs: string): string[] {
  const src = readText(abs)
  if (!src.includes('style={{')) return []
  const sf = ts.createSourceFile(abs, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const hits: string[] = []
  const visit = (node: ts.Node): void => {
    if (
      ts.isJsxAttribute(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'style' &&
      node.initializer &&
      ts.isJsxExpression(node.initializer) &&
      node.initializer.expression &&
      ts.isObjectLiteralExpression(node.initializer.expression)
    ) {
      for (const prop of node.initializer.expression.properties) {
        if ((ts.isPropertyAssignment(prop) || ts.isShorthandPropertyAssignment(prop)) && ts.isIdentifier(prop.name)) {
          if (BANNED_INLINE_COLOR_PROPS.has(prop.name.text)) hits.push(prop.name.text)
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return hits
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

  it('bans hardcoded hex and rgb/hsl literals in renderer TSX/TS outside brand icon assets', () => {
    const tsxFiles = walk(RENDERER_SRC, (n) => n.endsWith('.tsx')).filter(
      (abs) => !TSX_ICON_ALLOWLIST.has(posixRel(abs))
    )
    const tsFiles = walk(RENDERER_SRC, (n) => n.endsWith('.ts')).filter(
      (abs) => !TS_COLOR_ALLOWLIST.has(posixRel(abs))
    )
    const violations: string[] = []
    for (const abs of [...tsxFiles, ...tsFiles]) {
      if (RAW_COLOR_RE.test(readText(abs))) violations.push(posixRel(abs))
    }
    expect(violations).toEqual([])
  })

  it('bans inline style={{ color/background/border/boxShadow }} props across renderer TSX', () => {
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
