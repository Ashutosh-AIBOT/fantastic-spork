// Turns the researched companies (scripts/data/companies/<industry>/<slug>.json, from scripts/enrich-companies.mjs) into the websites and cards of the World Companies user:
//   node scripts/add-company-sources.mjs          (rebuilt from the files every time; the ids are stable)
//   then: node scripts/gen-website-scrapers.mjs && node scripts/gen-all-scrapping.mjs
// A company is a "domain" numbered 2000 + its place in scripts/data/world-companies.mjs, and has five cards (the sections below). Every website has its own id `wc-<company>-<kind>`;
// the researched cards and the page views have a reader of their own (found by id, see src/All-Scrapping/shared-leader-readers), the others are feeds.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { COMPANY_DOMAINS } from './data/world-companies.mjs'
import { slug } from './gen-all-scrapping.mjs'
import { NOT_READ, hostOf } from './add-leader-sources.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const KIT = join(ROOT, 'src/All-Scrapping/tester-website-scrapers/shared-website-scraper')
const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
export const BASE = 2000
export const SECTIONS = { overview: '1. Company overview', funding: '2. Funding and growth', team: '3. Leadership and team', social: '4. Website, products and code', news: '5. News and trending now' }

/** The websites one researched company needs: { id, name, url, use, section, host, status, hint }. */
export function sitesOf(p, s) {
  const out = []; const add = (kind, o) => out.push({ id: `wc-${s}-${kind}`, host: hostOf(o.url), status: 'pending', ...o })
  const wd = `https://www.wikidata.org/wiki/${p.wikidata}`
  add('overview', { name: `${p.name}: overview (researched)`, url: wd, use: 'What the company does, when and where it was founded', section: SECTIONS.overview, hint: { note: 'Researched from Wikidata and Wikipedia; refresh with node scripts/enrich-companies.mjs' } })
  add('funding', { name: `${p.name}: funding and growth (researched)`, url: wd, use: 'Funding rounds, listing, and staff, revenue and value by year (estimates, with sources)', section: SECTIONS.funding, hint: { note: 'Researched from Wikidata plus a curated rounds file; check the source of each figure' } })
  add('team', { name: `${p.name}: leadership and team (researched)`, url: wd, use: 'Founders, chief executives and board', section: SECTIONS.team, hint: { note: 'Researched from Wikidata' } })
  const h = p.handles ?? {}
  if (h.website) add('site', { name: `${p.name}: official website`, url: h.website, use: 'The company\'s own website', section: SECTIONS.social, hint: { note: 'Official website (found in Wikidata)' } })
  if (h.github) add('github', { name: `${p.name}: GitHub`, url: `https://github.com/${h.github}`, use: 'Public code and releases', section: SECTIONS.social, hint: { feedUrl: `https://github.com/${h.github}.atom` } })
  if (h.bluesky) add('bluesky', { name: `${p.name}: Bluesky`, url: `https://bsky.app/profile/${h.bluesky}`, use: 'Posts on Bluesky', section: SECTIONS.social, hint: { feedUrl: `https://bsky.app/profile/${h.bluesky}/rss` } })
  const m = /^@?([^@]+)@(.+)$/.exec(h.mastodon ?? ''); if (m) add('mastodon', { name: `${p.name}: Mastodon`, url: `https://${m[2]}/@${m[1]}`, use: 'Posts on Mastodon', section: SECTIONS.social, hint: { feedUrl: `https://${m[2]}/@${m[1]}.rss` } })
  for (const [k, [label, host, url]] of Object.entries(NOT_READ)) if (h[k]) add(k, { name: `${p.name}: ${label}`, url: url(h[k]), host, use: `${label} profile (link only)`, section: SECTIONS.social, status: 'tool', hint: { reason: `Not read: ${host} forbids automated reading or needs a login. The link is kept so you can open it.` } })
  if (h.youtubeChannelId) add('youtube', { name: `${p.name}: YouTube channel`, url: `https://www.youtube.com/channel/${h.youtubeChannelId}`, host: 'youtube.com', use: 'YouTube channel (link only)', section: SECTIONS.social, status: 'tool', hint: { reason: 'Not read: youtube.com forbids automated reading of its channel feeds in robots.txt. The link is kept so you can open it.' } })
  add('hn', { name: `${p.name}: Hacker News mentions`, url: `https://hn.algolia.com/?q=${encodeURIComponent(`"${p.name}"`)}`, host: 'hn.algolia.com', use: 'The newest Hacker News stories that name the company', section: SECTIONS.news, hint: { note: 'Public Hacker News search API', schedule: { timesPerDay: 6, windowStartHour: 0, windowEndHour: 24 } } })
  if (p.wikipedia) add('views', { name: `${p.name}: Wikipedia page views`, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.wikipedia.replace(/ /g, '_'))}`, use: 'How many people opened the article each day', section: SECTIONS.news, hint: { schedule: { timesPerDay: 1, windowStartHour: 6, windowEndHour: 22 }, note: 'Official Wikimedia page-views API' } })
  return out
}

/** All researched companies of all industries: fields[] (an industry, with its companies and their domain numbers) and people{} (the researched data). */
export function collect(domains = COMPANY_DOMAINS, dir = join(ROOT, 'scripts/data/companies')) {
  const fields = []; const people = {}; let n = 0
  for (const d of domains) {
    const seen = new Set(); const list = []
    for (const c of d.companies) {
      const s = slug(c.name); if (seen.has(s)) continue; seen.add(s); const domain = BASE + n++
      const f = join(dir, d.key, `${s}.json`); if (!existsSync(f)) continue
      people[s] ??= read(f); list.push({ slug: s, name: c.name, role: c.about, country: c.country, domain })
    }
    if (list.length) fields.push({ key: d.key, title: d.title, about: d.about, people: list })
  }
  return { fields, people }
}

export function merge({ companies, registry, sources, hints }) {
  const byId = new Map(registry.sites.map((s) => [s.id, s])); const added = { sites: 0, rows: 0 }
  for (const f of companies.fields) for (const co of f.people) {
    for (const s of sitesOf(companies.people[co.slug], co.slug)) {
      if (!byId.has(s.id)) { const site = { id: s.id, name: s.name, host: s.host, url: s.url, kind: 'source', domain: co.domain, status: s.status }; registry.sites.push(site); byId.set(s.id, site); added.sites++ }
      const list = (sources.sites[s.id] ??= [])
      if (!list.some((r) => r.section === s.section && new RegExp(`-${co.domain}-\\d+$`).test(r.id))) { list.push({ id: `${s.id}-${co.domain}-${Number(/^\d/.exec(s.section)?.[0] ?? 0)}`, name: s.name, url: s.url, use: s.use, section: s.section, sectionKind: 'company', sourceType: /researched/.test(s.name) ? '🔎 Research' : '📰 Feed', india: false, methodHint: s.hint?.feedUrl ? 'feed' : 'api', rung: null, lastRunAt: null, error: null }); added.rows++ }
      if (s.hint) hints.sites[s.id] = { ...(hints.sites[s.id] ?? {}), ...s.hint }
    }
  }
  registry.sites.sort((a, b) => a.id.localeCompare(b.id))
  return added
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const regPath = join(KIT, 'websites.json'); const srcPath = join(ROOT, 'resources/website-scraper-sources.json'); const hintPath = join(KIT, 'hints.json')
  const registry = read(regPath); const sources = read(srcPath); const hints = read(hintPath); const companies = collect()
  registry.sites = registry.sites.filter((x) => !x.id.startsWith('wc-')); for (const k of Object.keys(sources.sites)) if (k.startsWith('wc-')) delete sources.sites[k]; for (const k of Object.keys(hints.sites)) if (k.startsWith('wc-')) delete hints.sites[k]
  const added = merge({ companies, registry, sources, hints })
  const sourceIds = new Set(registry.sites.filter((s) => s.kind === 'source').map((s) => s.id))
  const rows = Object.entries(sources.sites).filter(([id]) => sourceIds.has(id)).reduce((n, [, l]) => n + l.length, 0)
  const uniqueUrls = new Set(Object.entries(sources.sites).filter(([id]) => sourceIds.has(id)).flatMap(([, l]) => l.map((r) => r.url))).size
  registry.stats = { ...registry.stats, sourceRows: rows, uniqueUrls, hosts: registry.sites.filter((s) => s.kind === 'source').length }
  writeFileSync(regPath, JSON.stringify(registry, null, 2) + '\n'); writeFileSync(srcPath, JSON.stringify(sources, null, 2) + '\n'); writeFileSync(hintPath, JSON.stringify(hints, null, 2) + '\n')
  writeFileSync(join(ROOT, 'resources/world-companies.json'), JSON.stringify(companies) + '\n')
  console.log(`${companies.fields.reduce((n, f) => n + f.people.length, 0)} companies; added ${added.sites} websites and ${added.rows} links`)
}
