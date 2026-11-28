#!/usr/bin/env node
/**
 * Read-only baseline & progress metrics for Cosmic Browser redesign-v2.
 * Usage: node scripts/redesign-metrics.mjs [--json]
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = process.cwd()
const RENDERER_SRC = join(ROOT, 'src/renderer/src')

const COLOR_PROP_RE =
  /\b(color|background|backgroundColor|border|borderColor|borderTopColor|borderRightColor|borderBottomColor|borderLeftColor|outlineColor|fill|stroke|boxShadow|textShadow|accentColor)\s*:/i
const HEX_RE = /#[0-9a-fA-F]{3,8}\b/g
const COLOR_FN_RE = /\b(?:rgba?|hsla?)\s*\(/g
const INLINE_STYLE_RE = /\bstyle=\{\{/g

function walk(dir, exts, out = []) {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name)
    const st = statSync(abs)
    if (st.isDirectory()) walk(abs, exts, out)
    else if (exts.some((ext) => name.endsWith(ext))) out.push(abs)
  }
  return out.sort()
}

function countMatches(text, re) {
  const m = text.match(re)
  return m ? m.length : 0
}

function analyzeCss() {
  const files = walk(RENDERER_SRC, ['.css'])
  const perFile = []
  let totalLines = 0
  let totalHex = 0
  let totalColorFn = 0
  let nonTokenHex = 0
  let nonTokenColorFn = 0

  for (const abs of files) {
    const rel = relative(ROOT, abs).replaceAll('\\', '/')
    const text = readFileSync(abs, 'utf8')
    const lines = text.split('\n').length
    const hex = countMatches(text, HEX_RE)
    const colorFn = countMatches(text, COLOR_FN_RE)
    const isTokenFile = rel.includes('styles/00-tokens/tokens.css')
    totalLines += lines
    totalHex += hex
    totalColorFn += colorFn
    if (!isTokenFile) {
      nonTokenHex += hex
      nonTokenColorFn += colorFn
    }
    perFile.push({ file: rel, lines, hex, colorFn })
  }

  return {
    fileCount: files.length,
    totalLines,
    totalHex,
    totalColorFn,
    nonTokenHex,
    nonTokenColorFn,
    perFile
  }
}

function analyzeTsx() {
  const files = walk(RENDERER_SRC, ['.tsx', '.ts'])
  const perFile = []
  let inlineStyles = 0
  let inlineColorStyles = 0
  let totalHex = 0
  let totalColorFn = 0

  for (const abs of files) {
    const rel = relative(ROOT, abs).replaceAll('\\', '/')
    const text = readFileSync(abs, 'utf8')
    const styles = countMatches(text, INLINE_STYLE_RE)
    const hex = countMatches(text, HEX_RE)
    const colorFn = countMatches(text, COLOR_FN_RE)

    let colorStyles = 0
    for (const line of text.split('\n')) {
      if (line.includes('style={{') && (COLOR_PROP_RE.test(line) || HEX_RE.test(line) || COLOR_FN_RE.test(line))) {
        colorStyles += 1
      }
      HEX_RE.lastIndex = 0
      COLOR_FN_RE.lastIndex = 0
    }

    inlineStyles += styles
    inlineColorStyles += colorStyles
    totalHex += hex
    totalColorFn += colorFn

    if (styles > 0 || hex > 0 || colorFn > 0) {
      perFile.push({ file: rel, inlineStyles: styles, inlineColorStyles: colorStyles, hex, colorFn })
    }
  }

  return {
    fileCount: files.length,
    inlineStyles,
    inlineColorStyles,
    totalHex,
    totalColorFn,
    perFile
  }
}

const css = analyzeCss()
const tsx = analyzeTsx()
const summary = {
  rendererSrc: 'src/renderer/src',
  inlineStyleCount: tsx.inlineStyles,
  inlineColorStyleLines: tsx.inlineColorStyles,
  hexLiteralsTotal: css.totalHex + tsx.totalHex,
  hexLiteralsCss: css.totalHex,
  hexLiteralsNonTokenCss: css.nonTokenHex,
  hexLiteralsTsx: tsx.totalHex,
  colorFunctionsTotal: css.totalColorFn + tsx.totalColorFn,
  colorFunctionsCss: css.totalColorFn,
  colorFunctionsNonTokenCss: css.nonTokenColorFn,
  colorFunctionsTsx: tsx.totalColorFn,
  cssFileCount: css.fileCount,
  cssTotalLines: css.totalLines
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ summary, cssPerFile: css.perFile, tsxWithStylesOrColors: tsx.perFile }, null, 2))
} else {
  console.log('Cosmic Browser Redesign Metrics (src/renderer/src)')
  console.log('================================================')
  console.log(`Inline style={{ count:         ${summary.inlineStyleCount}`)
  console.log(`Inline color-style lines:      ${summary.inlineColorStyleLines}`)
  console.log(`Hex literals (total):          ${summary.hexLiteralsTotal} (CSS: ${summary.hexLiteralsCss}, TSX/TS: ${summary.hexLiteralsTsx})`)
  console.log(`Hex literals (non-token CSS):  ${summary.hexLiteralsNonTokenCss}`)
  console.log(`rgb/hsl calls (total):         ${summary.colorFunctionsTotal} (CSS: ${summary.colorFunctionsCss}, TSX/TS: ${summary.colorFunctionsTsx})`)
  console.log(`CSS files / total lines:       ${summary.cssFileCount} files / ${summary.cssTotalLines} lines`)
}

