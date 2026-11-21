// Adds the websites and cards listed in scripts/data/trending-additions.json to the Trending domain (domain 0).
//   node scripts/add-trending-sources.mjs          write (safe to run again: nothing is added twice)
//   then: node scripts/gen-website-scrapers.mjs && node scripts/gen-all-scrapping.mjs
// It changes: the registry (websites.json), the sources (resources/website-scraper-sources.json) and the hints (feed addresses, so the first read is one request).
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const KIT = join(ROOT, 'src/All-Scrapping/tester-website-scrapers/shared-website-scraper')
const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
const slug = (host) => host.toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const hostOf = (url) => new URL(url).hostname.toLowerCase().replace(/^www\./, '')

export function merge({ additions, registry, sources, hints }) {
  const byId = new Map(registry.sites.map((s) => [s.id, s]))
  let next = Math.max(0, ...Object.values(sources.sites).flat().map((r) => (/-0-(\d+)$/.exec(r.id) ? Number(/-0-(\d+)$/.exec(r.id)[1]) : 0))) + 1
  const added = { sites: 0, rows: 0 }
  const row = (siteId, section, r) => {
    const list = (sources.sites[siteId] ??= [])
    if (list.some((x) => /-0-\d+$/.test(x.id) && x.section === section && x.url === r.url)) return
    list.push({ id: `${siteId}-0-${next++}`, name: r.name, url: r.url, use: r.use, section, sectionKind: 'trend', sourceType: '📰 Feed', india: false, methodHint: 'feed', rung: null, lastRunAt: null, error: null }); added.rows++
  }
  for (const s of additions.sections) {
    for (const i of s.sites) {
      const id = slug(hostOf(i.url))
      if (!byId.has(id)) { const site = { id, name: i.name, host: hostOf(i.url), url: i.url.replace(/\/$/, ''), kind: 'source', domain: 0, status: 'pending' }; registry.sites.push(site); byId.set(id, site); added.sites++ }
      for (const section of [s.section, ...(i.also ?? [])]) row(id, section, i)
      const h = (hints.sites[id] ??= {})
      if (i.feed) { const list = new Set([...(h.feedUrls ?? []), ...(h.feedUrl ? [h.feedUrl] : []), i.feed]); if (list.size > 1) { h.feedUrls = [...list]; delete h.feedUrl } else h.feedUrl = i.feed }
      h.note ??= `${i.name}: ${i.use} (public feed)`
    }
  }
  for (const g of additions.reuse) for (const r of g.rows) { if (!byId.has(r.site)) throw new Error(`unknown website ${r.site}`); row(r.site, g.section, r) }
  registry.sites.sort((a, b) => a.id.localeCompare(b.id))
  return added
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const regPath = join(KIT, 'websites.json'); const srcPath = join(ROOT, 'resources/website-scraper-sources.json'); const hintPath = join(KIT, 'hints.json')
  const registry = read(regPath); const sources = read(srcPath); const hints = read(hintPath)
  const added = merge({ additions: read(join(ROOT, 'scripts/data/trending-additions.json')), registry, sources, hints })
  const sourceIds = new Set(registry.sites.filter((s) => s.kind === 'source').map((s) => s.id)); const rows = Object.entries(sources.sites).filter(([id]) => sourceIds.has(id)).reduce((n, [, l]) => n + l.length, 0) // the rows of the domains (the job portals' rows are not counted)
  const uniqueUrls = new Set(Object.entries(sources.sites).filter(([id]) => sourceIds.has(id)).flatMap(([, l]) => l.map((r) => r.url))).size
  registry.stats = { ...registry.stats, sourceRows: rows, uniqueUrls, hosts: registry.sites.filter((s) => s.kind === 'source').length }
  writeFileSync(regPath, JSON.stringify(registry, null, 2) + '\n'); writeFileSync(srcPath, JSON.stringify(sources, null, 2) + '\n'); writeFileSync(hintPath, JSON.stringify(hints, null, 2) + '\n')
  console.log(`added ${added.sites} websites and ${added.rows} links`)
}
