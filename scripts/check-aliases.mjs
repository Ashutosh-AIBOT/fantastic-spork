#!/usr/bin/env node
/**
 * Verifies every CSS custom property referenced via var(--...) without fallback
 * in src/renderer/src has a definition in tokens.css, aliases.css, or a scoped module.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()
const RENDERER_SRC = join(ROOT, 'src/renderer/src')

function walk(dir, exts, out = []) {
  for (const name of readdirSync(dir)) {
    const abs = join(dir, name)
    if (statSync(abs).isDirectory()) walk(abs, exts, out)
    else if (exts.some((ext) => name.endsWith(ext))) out.push(abs)
  }
  return out
}

const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '')

const defined = new Set()
for (const file of [
  join(RENDERER_SRC, 'styles/00-tokens/tokens.css'),
  join(RENDERER_SRC, 'styles/00-tokens/aliases.css')
]) {
  for (const m of stripComments(readFileSync(file, 'utf8')).matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
    defined.add(m[1])
  }
}

const scopedDefined = new Set()
for (const file of walk(RENDERER_SRC, ['.css', '.ts', '.tsx'])) {
  for (const m of stripComments(readFileSync(file, 'utf8')).matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
    scopedDefined.add(m[1])
  }
}

const used = new Set()
const usedNoFallback = new Set()
for (const file of walk(RENDERER_SRC, ['.css', '.ts', '.tsx'])) {
  const clean = stripComments(readFileSync(file, 'utf8'))
  for (const m of clean.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)\s*(,?)/g)) {
    used.add(m[1])
    if (!m[2]) usedNoFallback.add(m[1])
  }
}

const missing = [...usedNoFallback].filter((v) => !defined.has(v) && !scopedDefined.has(v)).sort()
console.log(
  `Checked ${used.size} CSS variables (${usedNoFallback.size} without fallback, ${defined.size} in tokens+aliases).`
)
if (missing.length > 0) {
  console.error('Missing CSS variable definitions:', missing)
  process.exit(1)
}
console.log('All required CSS variables have definitions.')
