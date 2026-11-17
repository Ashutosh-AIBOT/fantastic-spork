// Re-imports the knowledge domains from Domain_Sources_v2/00_INDEX.md into src/shared/domains.json.
//   node scripts/gen-domains.mjs [path to Domain_Sources_v2]
// Existing ids are kept: names, groups and counts are refreshed, new ids are added, and a domain that is no
// longer in the index is marked "removed" (never deleted), so saved card domains stay valid.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = resolve(process.argv[2] ?? join(ROOT, '..', 'Domain_Sources_v2'))
const FILE = join(ROOT, 'src/shared/domains.json')

/** Pure: the domains listed in the index text. */
export function parseIndex(text) {
  const out = []
  let group = 'Trending'
  for (const line of text.split('\n')) {
    const g = line.match(/^## (?:\S+ )?Group [A-Z] — (.*?)(?: \(Domains.*\))?$/)
    if (g) { group = g[1].trim(); continue }
    if (line.startsWith('## 🔥 Domain 0')) group = 'Trending'
    const m = line.match(/^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*([\d,]+)\s*\|/)
    if (m) out.push({ n: Number(m[1]), name: m[2].trim(), group, sources: Number(m[3].replace(/,/g, '')) })
  }
  return out
}

/** Pure: merge the index into the existing list without changing or reusing any id. */
export function mergeDomains(existing, fresh) {
  const byId = new Map(existing.map((d) => [d.n, d]))
  const seen = new Set()
  for (const f of fresh) {
    seen.add(f.n)
    const old = byId.get(f.n)
    byId.set(f.n, old ? { ...old, ...f, removed: undefined } : f)
  }
  for (const [n, d] of byId) if (!seen.has(n)) byId.set(n, { ...d, removed: true })
  return [...byId.values()].sort((a, b) => a.n - b.n).map((d) => JSON.parse(JSON.stringify(d)))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const index = join(SOURCE, '00_INDEX.md')
  if (!existsSync(index)) { console.error(`Cannot find ${index}`); process.exit(1) }
  const existing = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : []
  const merged = mergeDomains(existing, parseIndex(readFileSync(index, 'utf8')))
  writeFileSync(FILE, JSON.stringify(merged, null, 2) + '\n')
  console.log(`${merged.length} domains (${merged.filter((d) => d.removed).length} removed) written to src/shared/domains.json`)
}
