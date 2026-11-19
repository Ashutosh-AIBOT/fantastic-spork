// Move files or folders and rewrite every import, dynamic import and vi.mock path that points at them.
//   node scripts/move-files.mjs moves.json [--dry]
// moves.json: [{ "from": "src/main/agentwork", "to": "src/All-Scrapping/suites-collection/full-control/agentwork/main" }, ...]
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const EXTS = ['.ts', '.tsx', '.mts', '.js', '.mjs', '.json', '.css']
const CODE = /\.(ts|tsx|mts|mjs|js)$/
const SPEC = /((?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*|\bvi\.(?:mock|doMock|importActual|importMock)\s*\(\s*))(['"])([^'"\n]+)\2/g

/** Pure. `files` maps repo-relative path to text. Returns the new path -> text map and the old -> new path map. */
export function applyMoves(files, moves, keep = []) {
  const paths = Object.keys(files)
  const map = new Map()
  for (const { from, to } of moves) {
    const f = from.replace(/\/+$/, '')
    for (const p of paths) {
      if (p === f) map.set(p, to)
      else if (p.startsWith(f + '/')) map.set(p, to.replace(/\/+$/, '') + p.slice(f.length))
    }
  }
  const dest = (p) => map.get(p) ?? p
  const resolve = (spec, importer) => {
    const [bare, query = ''] = spec.split('?')
    let base
    if (bare.startsWith('@shared/')) base = 'src/shared/' + bare.slice(8)
    else if (bare.startsWith('@renderer/')) base = 'src/renderer/src/' + bare.slice(10)
    else if (bare.startsWith('.')) base = posix.normalize(posix.join(posix.dirname(importer), bare))
    else return null
    const cands = [[base, 'file'], ...EXTS.map((e) => [base + e, 'file']), ...EXTS.map((e) => [`${base}/index${e}`, 'index'])]
    const hit = cands.find(([c]) => files[c] !== undefined)
    return hit ? { target: hit[0], kind: hit[1], query, bare } : null
  }
  const out = {}
  for (const p of paths) {
    const newPath = dest(p)
    let text = files[p]
    if (CODE.test(p)) {
      text = text.replace(SPEC, (all, pre, q, spec) => {
        const r = resolve(spec, p)
        if (!r) return all
        const newTarget = dest(r.target)
        if (newTarget === r.target && newPath === p) return all
        let rel
        if (r.kind === 'index') rel = posix.relative(posix.dirname(newPath), posix.dirname(newTarget)) || '.'
        else {
          rel = posix.relative(posix.dirname(newPath), newTarget)
          if (!posix.extname(r.bare) || !EXTS.includes(posix.extname(r.bare))) rel = rel.replace(/\.(tsx?|mts)$/, '')
        }
        let next = rel.startsWith('.') ? rel : './' + rel
        if (r.bare.startsWith('@shared/') && newTarget.startsWith('src/shared/')) next = '@shared/' + newTarget.slice('src/shared/'.length).replace(/\.(tsx?|mts)$/, '')
        else if (r.bare.startsWith('@renderer/') && newTarget.startsWith('src/renderer/src/')) next = '@renderer/' + newTarget.slice('src/renderer/src/'.length).replace(/\.(tsx?|mts)$/, '')
        return `${pre}${q}${next}${r.query ? '?' + r.query : ''}${q}`
      })
    }
    out[newPath] = keep.includes(p) ? files[p] : text
  }
  return { files: out, map }
}

function walk(root, dir, acc) {
  for (const name of readdirSync(join(root, dir))) {
    if (['node_modules', '.git', 'out', 'dist', '.scratch'].includes(name)) continue
    const rel = dir ? `${dir}/${name}` : name
    if (statSync(join(root, rel)).isDirectory()) walk(root, rel, acc)
    else acc.push(rel)
  }
  return acc
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const moves = JSON.parse(readFileSync(join(root, process.argv[2]), 'utf8'))
  const dry = process.argv.includes('--dry')
  const files = {}
  for (const top of ['src', 'tests', 'scripts']) for (const p of walk(root, top, [])) {
    if (/\.(ts|tsx|mts|mjs|js|json|css|md)$/.test(p) || p.endsWith('AGENTS.md')) files[p] = readFileSync(join(root, p), 'utf8')
  }
  const keepArg = process.argv.find((a) => a.startsWith('--keep='))
  const { files: out, map } = applyMoves(files, moves, keepArg ? keepArg.slice(7).split(',') : [])
  let changed = 0
  for (const [oldP, newP] of map) {
    if (!dry) { mkdirSync(dirname(join(root, newP)), { recursive: true }); execFileSync('git', ['mv', oldP, newP], { cwd: root }) }
  }
  for (const [p, text] of Object.entries(out)) {
    const orig = files[[...map].find(([, n]) => n === p)?.[0] ?? p]
    if (orig !== text) { changed++; if (!dry) writeFileSync(join(root, p), text) }
  }
  const sizeFile = join(root, 'tests/architecture/file-size-baseline.json')
  if (existsSync(sizeFile) && !dry) {
    const base = JSON.parse(readFileSync(sizeFile, 'utf8'))
    const next = {}
    for (const [k, v] of Object.entries(base)) next[map.get(k) ?? k] = v
    writeFileSync(sizeFile, JSON.stringify(Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b))), null, 2) + '\n')
  }
  console.log(`${dry ? 'would move' : 'moved'} ${map.size} files, rewrote imports in ${changed} files`)
}
