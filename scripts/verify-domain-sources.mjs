// Proves that every row of the Domain_Sources_v2 .md files is in a domain folder's websites.json:
//   node scripts/verify-domain-sources.mjs [folder with the .md files]
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hostOf, parseDomainFile } from './import-domain-sources.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASE = join(ROOT, 'src/All-Scrapping/domains-scrapper')

/** Multiset of "domain|url|name|section" for every link in the domain folders. */
export function linksOnDisk(base = BASE) {
  const have = new Map()
  for (const g of readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory() && /^\d{2}-/.test(d.name)))
    for (const d of readdirSync(join(base, g.name), { withFileTypes: true }).filter((x) => x.isDirectory())) {
      const f = join(base, g.name, d.name, 'websites.json'); if (!existsSync(f)) continue
      const n = Number(d.name.slice(0, 3))
      for (const s of JSON.parse(readFileSync(f, 'utf8'))) for (const l of s.links) { const k = `${n}|${l.url}|${l.name}|${l.section}`; have.set(k, (have.get(k) ?? 0) + 1) }
    }
  return have
}

/** Every md row not found on disk (empty list = nothing would be lost). */
export function missingRows(dir, base = BASE) {
  const have = linksOnDisk(base); const missing = []; let rows = 0
  for (const f of readdirSync(dir).filter((x) => /^\d{3}_.*\.md$/.test(x))) {
    for (const r of parseDomainFile(readFileSync(join(dir, f), 'utf8'), f)) {
      rows++; const k = `${r.domain}|${r.url}|${r.name}|${r.section}`
      if ((have.get(k) ?? 0) > 0) have.set(k, have.get(k) - 1); else missing.push({ file: f, line: r.line, name: r.name, url: r.url, host: hostOf(r.url) })
    }
  }
  return { rows, missing }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? join(ROOT, '..', 'Domain_Sources_v2')
  const { rows, missing } = missingRows(dir)
  console.log(`${rows - missing.length} of ${rows} rows are on disk`)
  if (missing.length) { console.log(missing.slice(0, 20)); process.exit(1) }
}
