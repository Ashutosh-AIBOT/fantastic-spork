import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(process.cwd(), 'src/renderer/src')
const SKIP_FILES = new Set(['AppIcon.tsx', 'XomniLogo.tsx', 'ShellIcons.tsx', 'xomni-image.ts', 'void-image.ts', 'profile-avatar.ts'])

const COLOR_MAP = [
  ['#ffffff', 'var(--text)'],
  ['#fff', 'var(--text)'],
  ['#f8fafc', 'var(--text)'],
  ['#f1f5f9', 'var(--text)'],
  ['#e2e8f0', 'var(--text)'],
  ['#cbd5e1', 'var(--text-secondary)'],
  ['#94a3b8', 'var(--text-muted)'],
  ['#9ca3af', 'var(--text-muted)'],
  ['#64748b', 'var(--text-muted)'],
  ['#475569', 'var(--text-muted)'],
  ['#1e293b', 'var(--surface-2)'],
  ['#0f172a', 'var(--surface-1)'],
  ['#111318', 'var(--bg)'],
  ['#0a0b0e', 'var(--bg)'],
  ['#34d399', 'var(--success)'],
  ['#10b981', 'var(--success)'],
  ['#22c55e', 'var(--success)'],
  ['#4ade80', 'var(--success)'],
  ['#86efac', 'var(--success)'],
  ['#fbbf24', 'var(--warning)'],
  ['#f59e0b', 'var(--warning)'],
  ['#eab308', 'var(--warning)'],
  ['#fde047', 'var(--warning)'],
  ['#facc15', 'var(--warning)'],
  ['#f87171', 'var(--danger)'],
  ['#ef4444', 'var(--danger)'],
  ['#fca5a5', 'var(--danger)'],
  ['#fecaca', 'var(--danger)'],
  ['#38bdf8', 'var(--info)'],
  ['#60a5fa', 'var(--info)'],
  ['#3b82f6', 'var(--info)'],
  ['#818cf8', 'var(--accent-text)'],
  ['#a5b4fc', 'var(--accent-text)'],
  ['#a78bfa', 'var(--accent-text)'],
  ['#c084fc', 'var(--accent-text)'],
  ['#c4b5fd', 'var(--accent-text)'],
  ['#6366f1', 'var(--accent)'],
  ['#8b5cf6', 'var(--accent)'],
  ['rgba(255,255,255,0.02)', 'var(--surface-2)'],
  ['rgba(255, 255, 255, 0.02)', 'var(--surface-2)'],
  ['rgba(255,255,255,0.03)', 'var(--surface-2)'],
  ['rgba(255, 255, 255, 0.03)', 'var(--surface-2)'],
  ['rgba(255,255,255,0.04)', 'var(--surface-2)'],
  ['rgba(255, 255, 255, 0.04)', 'var(--surface-2)'],
  ['rgba(255,255,255,0.05)', 'var(--surface-2)'],
  ['rgba(255, 255, 255, 0.05)', 'var(--surface-2)'],
  ['rgba(255,255,255,0.06)', 'var(--border)'],
  ['rgba(255, 255, 255, 0.06)', 'var(--border)'],
  ['rgba(255,255,255,0.08)', 'var(--border)'],
  ['rgba(255, 255, 255, 0.08)', 'var(--border)'],
  ['rgba(255,255,255,0.1)', 'var(--border)'],
  ['rgba(255, 255, 255, 0.1)', 'var(--border)'],
  ['rgba(255,255,255,0.12)', 'var(--border)'],
  ['rgba(255, 255, 255, 0.12)', 'var(--border)'],
  ['rgba(255,255,255,0.14)', 'var(--border-strong)'],
  ['rgba(255, 255, 255, 0.14)', 'var(--border-strong)'],
  ['rgba(15,23,42,0.85)', 'var(--surface-1)'],
  ['rgba(15, 23, 42, 0.85)', 'var(--surface-1)'],
  ['rgba(15,23,42,0.9)', 'var(--surface-1)'],
  ['rgba(15, 23, 42, 0.9)', 'var(--surface-1)'],
  ['rgba(0,0,0,0.6)', 'var(--scrim)'],
  ['rgba(0,0,0,0.65)', 'var(--scrim)'],
  ['rgba(0,0,0,0.7)', 'var(--scrim)']
]

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (/\.(tsx|ts)$/.test(entry.name) && !SKIP_FILES.has(entry.name)) out.push(full)
  }
  return out
}

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }

function transformText(src) {
  let next = src
  for (const [raw, tok] of COLOR_MAP) {
    const qRe = new RegExp(`(['"])${escapeRe(raw)}\\1`, 'gi')
    next = next.replace(qRe, `'${tok}'`)
    const bRe = new RegExp(`(border(?:Top|Bottom|Left|Right)?\\s*:\\s*['"][^'"]*?)${escapeRe(raw)}([^'"]*['"])`, 'gi')
    next = next.replace(bRe, (_, p1, p2) => `${p1}${tok}${p2}`)
  }
  return next
}

const args = process.argv.slice(2)
const apply = args.includes('--apply')
const dirArg = args.find((a) => a.startsWith('--dir='))?.slice(6)
const baseDir = dirArg ? path.resolve(process.cwd(), dirArg) : ROOT

const byFolder = new Map()
let filesChanged = 0

for (const file of walk(baseDir)) {
  const src = fs.readFileSync(file, 'utf8')
  const rel = path.relative(ROOT, file)
  const folder = rel.split(path.sep).slice(0, 2).join('/')
  const styleCount = (src.match(/style=\{\{/g) || []).length
  const hexCount = (src.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g) || []).length
  const transformed = transformText(src)
  const afterHex = (transformed.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g) || []).length
  const prev = byFolder.get(folder) || { styleCount: 0, beforeHex: 0, afterHex: 0 }
  prev.styleCount += styleCount
  prev.beforeHex += hexCount
  prev.afterHex += afterHex
  byFolder.set(folder, prev)
  if (apply && transformed !== src) {
    fs.writeFileSync(file, transformed, 'utf8')
    filesChanged++
  }
}

console.log(`inline-style-codemod (${apply ? 'APPLY' : 'DRY-RUN'}) base=${path.relative(process.cwd(), baseDir)}`)
for (const [folder, s] of [...byFolder.entries()].sort((a, b) => b[1].beforeHex - a[1].beforeHex)) {
  if (s.beforeHex > 0 || s.styleCount > 0) {
    console.log(`${folder.padEnd(32)} style={{:${String(s.styleCount).padStart(4)}  hex/rgb:${String(s.beforeHex).padStart(4)} -> ${String(s.afterHex).padStart(4)}`)
  }
}
if (apply) console.log(`Updated ${filesChanged} files.`)
