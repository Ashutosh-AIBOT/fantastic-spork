// Moves static inline `style={{ ... }}` (only literal values, on plain HTML/SVG tags) into shared CSS classes.
// Same declarations -> same class, so the page carries fewer style objects and the browser reuses one rule.
// Run: node scripts/static-style-codemod.mjs [--write]   (dry run by default). Output: styles/24-static/part-NN.css
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import ts from 'typescript'

const ROOT = path.resolve(process.cwd(), 'src/renderer/src')
const OUT_DIR = path.join(ROOT, 'styles/24-static')
const WRITE = process.argv.includes('--write')
const SKIP = new Set(['AppIcon.tsx', 'XomniLogo.tsx', 'ShellIcons.tsx'])
const UNITLESS = new Set(['opacity', 'zIndex', 'flex', 'flexGrow', 'flexShrink', 'fontWeight', 'lineHeight', 'order', 'zoom', 'aspectRatio', 'WebkitLineClamp', 'lineClamp', 'scale', 'gridColumn', 'gridRow', 'tabSize', 'fillOpacity', 'strokeOpacity'])
const kebab = (k) => (k.startsWith('--') ? k : k.replace(/^(Webkit|Moz|ms)/, (m) => '-' + m.toLowerCase()).replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()))

function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name)
    if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p, out) } else if (e.name.endsWith('.tsx') && !SKIP.has(e.name)) out.push(p)
  }
  return out
}

function literalValue(key, init) {
  if (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) { const t = init.text; return /[;{}\n]/.test(t) ? null : t }
  if (ts.isNumericLiteral(init)) return UNITLESS.has(key) || key.startsWith('--') || Number(init.text) === 0 ? init.text : init.text + 'px'
  if (ts.isPrefixUnaryExpression(init) && init.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(init.operand)) return '-' + init.operand.text + (UNITLESS.has(key) || Number(init.operand.text) === 0 ? '' : 'px')
  return null
}

const rules = new Map() // class -> declarations
let total = 0, moved = 0
const fileEdits = []
for (const file of walk(ROOT)) {
  const src = fs.readFileSync(file, 'utf8')
  if (!src.includes('style={{')) continue
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const edits = []
  const visit = (node) => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && ts.isIdentifier(node.tagName) && /^[a-z]/.test(node.tagName.text)) {
      const attrs = node.attributes.properties
      const style = attrs.find((a) => ts.isJsxAttribute(a) && a.name.text === 'style')
      if (style?.initializer && ts.isJsxExpression(style.initializer) && style.initializer.expression && ts.isObjectLiteralExpression(style.initializer.expression)) {
        total++
        const decls = []
        let ok = style.initializer.expression.properties.length > 0
        for (const p of style.initializer.expression.properties) {
          if (!ok) break
          if (!ts.isPropertyAssignment(p) || !(ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))) { ok = false; break }
          const key = p.name.text
          const v = literalValue(key, p.initializer)
          if (v === null || v === '') { ok = false; break }
          decls.push(`${kebab(key)}: ${v}`)
        }
        const cls = attrs.find((a) => ts.isJsxAttribute(a) && a.name.text === 'className')
        const clsOk = !cls || (cls.initializer && ts.isStringLiteral(cls.initializer))
        const dup = decls.length && new Set(decls.map((d) => d.split(':')[0])).size !== decls.length
        if (ok && clsOk && !dup) {
          const body = decls.join('; ')
          const name = 's-' + createHash('sha1').update(body).digest('hex').slice(0, 8)
          rules.set(name, body)
          moved++
          if (cls) {
            edits.push([cls.initializer.getStart() + 1 + cls.initializer.text.length, cls.initializer.getStart() + 1 + cls.initializer.text.length, ' ' + name])
            edits.push([style.getFullStart(), style.getEnd(), ''])
          } else edits.push([style.getStart(), style.getEnd(), `className="${name}"`])
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  if (edits.length) fileEdits.push([file, src, edits])
}

console.log(`inline style objects: ${total}; moved to classes: ${moved}; unique classes: ${rules.size}`)
if (!WRITE) process.exit(0)

for (const [file, src, edits] of fileEdits) {
  let out = src
  for (const [a, b, t] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + t + out.slice(b)
  fs.writeFileSync(file, out)
}
// CSS: the class is repeated three times so it wins over ordinary rules, like the inline style it replaces.
fs.rmSync(OUT_DIR, { recursive: true, force: true }); fs.mkdirSync(OUT_DIR, { recursive: true })
const lines = [...rules].sort(([a], [b]) => a.localeCompare(b)).map(([n, b]) => `.${n}.${n}.${n} { ${b}; }`)
const PER = 220, parts = []
for (let i = 0; i < lines.length; i += PER) {
  const name = `part-${String(parts.length + 1).padStart(2, '0')}.css`
  fs.writeFileSync(path.join(OUT_DIR, name), `/* generated by scripts/static-style-codemod.mjs */\n` + lines.slice(i, i + PER).join('\n') + '\n')
  parts.push(name)
}
fs.writeFileSync(path.join(ROOT, 'styles/24-static.css'), parts.map((p) => `@import './24-static/${p}';`).join('\n') + '\n')
console.log('written', parts.length, 'css parts')
