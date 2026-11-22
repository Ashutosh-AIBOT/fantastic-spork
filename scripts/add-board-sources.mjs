// Turns the Jobs Scrapper and Leads Scrapper data files into websites and cards:
//   node scripts/add-board-sources.mjs --board=jobs        (or --board=leads; rebuilt from the data file every time, ids are stable)
//   then: node scripts/gen-website-scrapers.mjs && node scripts/gen-all-scrapping.mjs
// NEW MODEL (a workspace with `profiles`): a profile is a level or a group ("Level 2 – Junior", "All government portals"), a card is a section of it, and a card holds 20 or more WEBSITES
// (each website has a row in that profile's section). Websites are shared: one site can sit in many cards. OLD MODEL (a workspace with `sites`): see below.
// A workspace is a kind of source, a profile is one website (a "domain" numbered 3000+ for jobs, 4000+ for leads), and a profile has up to two cards:
// "Latest jobs" / "Latest leads" (what the website publishes, read by an API, a feed or a reader of its own) and "Website and links" (its pages as links, so you can open them).
// A website that is only a link (forbidden to read, or behind a login) has the second card only, with the reason.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { JOB_WORKSPACES } from './data/world-jobs.mjs'
import { LEAD_WORKSPACES } from './data/world-leads.mjs'
import { TRENDING_WORKSPACES } from './data/world-trending.mjs'
import { EVENTS_WORKSPACES } from './data/world-events.mjs'
import { MARKET_WORKSPACES } from './data/world-market.mjs'
import { COUNTRY_WORKSPACES } from './data/world-country-news.mjs'
import { slug } from './gen-all-scrapping.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const KIT = join(ROOT, 'src/All-Scrapping/tester-website-scrapers/shared-website-scraper')
const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
const hostOf = (u) => new URL(u).hostname.toLowerCase().replace(/^www\./, '')
export const BOARDS = {
  jobs: { prefix: 'jb', base: 3000, workspaces: JOB_WORKSPACES, latest: '1. Latest jobs', links: '2. Website and links', file: 'resources/world-jobs.json', times: { api: 24, feed: 24, ats: 8 } },
  trending: { prefix: 'tr', base: 5000, workspaces: TRENDING_WORKSPACES, latest: '1. Latest', links: '2. Links', file: 'resources/world-trending.json', times: { api: 24, feed: 24, ats: 8 } },
  events: { prefix: 'es', base: 6000, workspaces: EVENTS_WORKSPACES, latest: '1. Latest', links: '2. Links', file: 'resources/world-events.json', times: { api: 6, feed: 6, ats: 6 } },
  market: { prefix: 'mk', base: 7000, workspaces: MARKET_WORKSPACES, latest: '1. Latest', links: '2. Links', file: 'resources/world-market.json', times: { api: 24, feed: 24, ats: 8 } },
  'country-news': { prefix: 'cn', base: 8000, workspaces: COUNTRY_WORKSPACES, latest: '1. Latest', links: '2. Links', file: 'resources/world-country-news.json', times: { api: 4, feed: 24, ats: 4 } },
  leads: { prefix: 'ld', base: 4000, workspaces: LEAD_WORKSPACES, latest: '1. Latest leads', links: '2. Website and links', file: 'resources/world-leads.json', times: { api: 12, feed: 6, ats: 6 } }
}

/** The websites of one profile: { id, name, url, use, section, host, status, hint }. `ref` is a reader name, or (for a feed) the feed address, or why a link is only a link. */
export function sitesOf(board, s) {
  const b = BOARDS[board]; const id = `${b.prefix}-${slug(s.name, 60)}`; const out = []
  const reads = s.kind !== 'link'
  if (reads) {
    const hint = { note: s.use, schedule: { timesPerDay: b.times[s.kind] ?? 6, windowStartHour: 0, windowEndHour: 24 } }
    if (/^https?:/.test(s.ref)) hint.feedUrl = s.ref
    out.push({ id, name: `${s.name}: ${b.latest.slice(3).toLowerCase()}`, url: s.url, use: s.use, section: b.latest, host: hostOf(s.url), status: 'pending', hint })
  }
  out.push({ id: `${id}-links`, name: `${s.name}: website and links`, url: s.url, use: reads ? `Open ${s.name} in your browser` : s.use, section: b.links, host: hostOf(s.url), status: 'tool', hint: { reason: reads ? 'Link only: open it in your browser.' : s.use } })
  return out
}

/** A website of the new model: { id, name, url, use, host, status, hint } (a link-only website is status 'tool'). */
export function siteRecord(board, s) {
  const b = BOARDS[board]; const id = `${b.prefix}-${slug(s.name, 60)}`; const reads = s.kind !== 'link'
  const hint = reads ? { note: s.use, schedule: { timesPerDay: s.perDay ?? b.times[s.kind] ?? 6, windowStartHour: 0, windowEndHour: 24 }, ...(/^https?:/.test(s.ref) ? { feedUrl: s.ref } : {}) } : { reason: s.use }
  return { id, name: s.name, url: s.url, use: s.use, section: '', host: hostOf(s.url), status: reads ? 'pending' : 'tool', hint, feed: /^https?:/.test(s.ref) }
}
const sectionNo = (section) => Number(/^\d+/.exec(section)?.[0] ?? 0)

/** The tree file the app reads: workspaces (fields) with their profiles (slug, name, what it gives, domain number, cards) and the websites (people: how each is read). */
export function collect(board) {
  const b = BOARDS[board]; const fields = []; const people = {}; let n = 0
  for (const w of b.workspaces) {
    const list = []; const seen = new Set()
    if (w.profiles) {
      for (const pr of w.profiles) {
        const sl = slug(pr.name, 60); if (seen.has(sl)) continue; seen.add(sl); const domain = b.base + n++
        const cards = pr.cards.map((c) => ({ section: c.section, sites: [...new Map(c.sites.map((x) => [slug(x.name, 60), x])).values()] }))
        for (const c of cards) for (const x of c.sites) { const k = slug(x.name, 60); if (people[k] && (people[k].url !== x.url || people[k].kind !== x.kind || people[k].ref !== x.ref)) throw new Error(`two websites share the id ${b.prefix}-${k}: ${people[k].kind} ${people[k].url} and ${x.kind} ${x.url}`); people[k] ??= { name: x.name, kind: x.kind, ref: x.ref, url: x.url } }
        list.push({ slug: sl, name: pr.name, role: pr.role, country: '', domain, cards })
      }
    } else for (const s of w.sites) { const sl = slug(s.name, 60); if (seen.has(sl)) continue; seen.add(sl); const domain = b.base + n++; people[sl] = { name: s.name, kind: s.kind, ref: s.ref, url: s.url }; list.push({ slug: sl, name: s.name, role: s.use, country: '', domain, site: s }) }
    fields.push({ key: w.key, title: w.title, about: w.about, people: list })
  }
  return { fields, people }
}

export function merge({ board, tree, registry, sources, hints }) {
  const byId = new Map(registry.sites.map((s) => [s.id, s])); const added = { sites: 0, rows: 0 }
  for (const f of tree.fields) for (const p of f.people) {
    if (p.cards) {
      for (const c of p.cards) for (const x of c.sites) {
        const s = siteRecord(board, x)
        if (!byId.has(s.id)) { const site = { id: s.id, name: s.name, host: s.host, url: s.url, kind: 'source', domain: p.domain, status: s.status }; registry.sites.push(site); byId.set(s.id, site); added.sites++ }
        const list = (sources.sites[s.id] ??= []); const rid = `${s.id}-${p.domain}-${sectionNo(c.section)}`
        if (!list.some((r) => r.id === rid)) { list.push({ id: rid, name: s.name, url: s.url, use: s.use, section: c.section, sectionKind: board, sourceType: s.feed ? '📰 Feed' : '🔌 API', india: false, methodHint: s.feed ? 'feed' : 'api', rung: null, lastRunAt: null, error: null }); added.rows++ }
        hints.sites[s.id] = { ...(hints.sites[s.id] ?? {}), ...s.hint }
      }
      continue
    }
    for (const s of sitesOf(board, p.site)) {
      if (!byId.has(s.id)) { const site = { id: s.id, name: s.name, host: s.host, url: s.url, kind: 'source', domain: p.domain, status: s.status }; registry.sites.push(site); byId.set(s.id, site); added.sites++ }
      const list = (sources.sites[s.id] ??= [])
      if (!list.some((r) => r.section === s.section && new RegExp(`-${p.domain}-\\d+$`).test(r.id))) { list.push({ id: `${s.id}-${p.domain}-${sectionNo(s.section)}`, name: s.name, url: s.url, use: s.use, section: s.section, sectionKind: board, sourceType: s.hint?.feedUrl ? '📰 Feed' : '🔌 API', india: false, methodHint: s.hint?.feedUrl ? 'feed' : 'api', rung: null, lastRunAt: null, error: null }); added.rows++ }
      if (s.hint) hints.sites[s.id] = { ...(hints.sites[s.id] ?? {}), ...s.hint }
    }
  }
  registry.sites.sort((a, b) => a.id.localeCompare(b.id))
  return added
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const board = (process.argv.find((a) => a.startsWith('--board=')) ?? '--board=jobs').split('=')[1]; const b = BOARDS[board]; if (!b) throw new Error(`no board ${board}`)
  const regPath = join(KIT, 'websites.json'); const srcPath = join(ROOT, 'resources/website-scraper-sources.json'); const hintPath = join(KIT, 'hints.json')
  const registry = read(regPath); const sources = read(srcPath); const hints = read(hintPath); const tree = collect(board); const own = `${b.prefix}-`
  registry.sites = registry.sites.filter((x) => !x.id.startsWith(own)); for (const k of Object.keys(sources.sites)) if (k.startsWith(own)) delete sources.sites[k]; for (const k of Object.keys(hints.sites)) if (k.startsWith(own)) delete hints.sites[k]
  const added = merge({ board, tree, registry, sources, hints })
  const sourceIds = new Set(registry.sites.filter((s) => s.kind === 'source').map((s) => s.id))
  const rows = Object.entries(sources.sites).filter(([id]) => sourceIds.has(id)).reduce((n, [, l]) => n + l.length, 0)
  const uniqueUrls = new Set(Object.entries(sources.sites).filter(([id]) => sourceIds.has(id)).flatMap(([, l]) => l.map((r) => r.url))).size
  registry.stats = { ...registry.stats, sourceRows: rows, uniqueUrls, hosts: registry.sites.filter((s) => s.kind === 'source').length }
  const file = { fields: tree.fields.map((f) => ({ ...f, people: f.people.map(({ site, cards, ...p }) => p) })), people: tree.people }
  writeFileSync(regPath, JSON.stringify(registry, null, 2) + '\n'); writeFileSync(srcPath, JSON.stringify(sources, null, 2) + '\n'); writeFileSync(hintPath, JSON.stringify(hints, null, 2) + '\n'); writeFileSync(join(ROOT, b.file), JSON.stringify(file) + '\n')
  console.log(`${board}: ${tree.fields.reduce((n, f) => n + f.people.length, 0)} websites in ${tree.fields.length} workspaces; added ${added.sites} websites and ${added.rows} links`)
}
