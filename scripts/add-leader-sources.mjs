// Turns the researched people (scripts/data/leaders/<field>/<slug>.json, from scripts/enrich-leaders.mjs) into the websites and cards of the World Leaders user:
//   node scripts/add-leader-sources.mjs          (safe to run again: nothing is added twice)
//   then: node scripts/gen-website-scrapers.mjs && node scripts/gen-all-scrapping.mjs
// A person is a "domain" numbered 1000 + their place in scripts/data/world-leaders.mjs (so a person keeps the same number when more people are researched), and has five cards:
// the sections below. Every website gets its own id `wl-<person>-<kind>`; the three researched cards and the page views have a reader of their own (found by id, see src/All-Scrapping/shared-leader-readers), the others are feeds.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CATEGORIES } from './data/world-leaders.mjs'
import { slug } from './gen-all-scrapping.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const KIT = join(ROOT, 'src/All-Scrapping/tester-website-scrapers/shared-website-scraper')
const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
export const BASE = 1000
export const SECTIONS = { life: '1. Life story', business: '2. Business and technology', study: '3. Studies and learning', social: '4. Social media and live activity', news: '5. News and trending now' }
const hostOf = (u) => new URL(u).hostname.toLowerCase().replace(/^www\./, '')
const NOT_READ = { x: ['X', 'x.com', (h) => `https://x.com/${h.replace(/^@/, '')}`], instagram: ['Instagram', 'instagram.com', (h) => `https://www.instagram.com/${h}/`], facebook: ['Facebook', 'facebook.com', (h) => `https://www.facebook.com/${h}`], linkedin: ['LinkedIn', 'linkedin.com', (h) => `https://www.linkedin.com/in/${h}/`], tiktok: ['TikTok', 'tiktok.com', (h) => `https://www.tiktok.com/@${h.replace(/^@/, '')}`] }

/** The websites one researched person needs: { id, name, url, use, section, host, status, hint } (hint: feedUrl / schedule / reason). */
export function sitesOf(p, slugName) {
  const out = []; const add = (kind, o) => out.push({ id: `wl-${slugName}-${kind}`, host: hostOf(o.url), status: 'pending', ...o })
  const wd = `https://www.wikidata.org/wiki/${p.wikidata}`
  add('life', { name: `${p.name}: life story (researched)`, url: wd, use: 'Born, family, awards and money (an estimate, with its year and source), year by year', section: SECTIONS.life, status: 'pending', hint: { note: 'Researched from Wikidata and Wikipedia; refresh with node scripts/enrich-leaders.mjs' } })
  add('business', { name: `${p.name}: business and roles (researched)`, url: wd, use: 'Companies and roles with their years', section: SECTIONS.business, status: 'pending', hint: { note: 'Researched from Wikidata' } })
  add('study', { name: `${p.name}: studies (researched)`, url: wd, use: 'Schools and universities with their years', section: SECTIONS.study, status: 'pending', hint: { note: 'Researched from Wikidata' } })
  const h = p.handles ?? {}
  if (h.website) add('site', { name: `${p.name}: official website`, url: h.website, use: 'The person\'s own website', section: SECTIONS.social, hint: { note: 'Official website (found in Wikidata)' } })
  if (h.youtubeChannelId) add('youtube', { name: `${p.name}: YouTube channel`, url: `https://www.youtube.com/channel/${h.youtubeChannelId}`, use: 'New videos', section: SECTIONS.social, hint: { feedUrl: `https://www.youtube.com/feeds/videos.xml?channel_id=${h.youtubeChannelId}` } })
  if (h.github) add('github', { name: `${p.name}: GitHub`, url: `https://github.com/${h.github}`, use: 'Public activity on GitHub', section: SECTIONS.social, hint: { feedUrl: `https://github.com/${h.github}.atom` } })
  if (h.bluesky) add('bluesky', { name: `${p.name}: Bluesky`, url: `https://bsky.app/profile/${h.bluesky}`, use: 'Posts on Bluesky', section: SECTIONS.social, hint: { feedUrl: `https://bsky.app/profile/${h.bluesky}/rss` } })
  const m = /^@?([^@]+)@(.+)$/.exec(h.mastodon ?? ''); if (m) add('mastodon', { name: `${p.name}: Mastodon`, url: `https://${m[2]}/@${m[1]}`, use: 'Posts on Mastodon', section: SECTIONS.social, hint: { feedUrl: `https://${m[2]}/@${m[1]}.rss` } })
  for (const [k, [label, host, url]] of Object.entries(NOT_READ)) if (h[k]) add(k, { name: `${p.name}: ${label}`, url: url(h[k]), host, use: `${label} profile (link only)`, section: SECTIONS.social, status: 'tool', hint: { reason: `Not read: ${host} forbids automated reading or needs a login. The link is kept so you can open it.` } })
  // General news is not read: Google News and Bing forbid automated reading in their robots.txt. What is read: Hacker News stories that name the person, the edits of their Wikipedia article, and its daily page views.
  add('hn', { name: `${p.name}: Hacker News mentions`, url: `https://hn.algolia.com/?q=${encodeURIComponent(`"${p.name}"`)}`, host: 'hn.algolia.com', use: 'The newest Hacker News stories that name the person', section: SECTIONS.news, hint: { note: 'Public Hacker News search API', schedule: { timesPerDay: 6, windowStartHour: 0, windowEndHour: 24 } } })
  if (p.wikipedia) {
    const t = encodeURIComponent(p.wikipedia.replace(/ /g, '_'))
    add('edits', { name: `${p.name}: Wikipedia edits`, url: `https://en.wikipedia.org/wiki/${t}`, use: 'The latest edits of the article: what people just changed about the person', section: SECTIONS.news, hint: { note: 'Official MediaWiki API', schedule: { timesPerDay: 6, windowStartHour: 0, windowEndHour: 24 } } })
    add('views', { name: `${p.name}: Wikipedia page views`, url: `https://en.wikipedia.org/wiki/${t}`, use: 'How many people opened the article each day', section: SECTIONS.news, hint: { schedule: { timesPerDay: 1, windowStartHour: 6, windowEndHour: 22 }, note: 'Official Wikimedia page-views API' } })
  }
  return out
}

/** All researched people of all fields: fields[] with their people (slug, domain number) and people{} (the researched data). */
export function collect(categories = CATEGORIES, dir = join(ROOT, 'scripts/data/leaders')) {
  const fields = []; const people = {}; let n = 0
  for (const c of categories) {
    const seen = new Set(); const list = []
    for (const p of c.people) {
      const s = slug(p.name); if (seen.has(s)) continue; seen.add(s); const domain = BASE + n++
      const f = join(dir, c.key, `${s}.json`); if (!existsSync(f)) continue
      people[s] ??= read(f); list.push({ slug: s, name: p.name, role: p.role, country: p.country, domain })
    }
    if (list.length) fields.push({ key: c.key, title: c.title, about: c.about, people: list })
  }
  return { fields, people }
}

export function merge({ leaders, registry, sources, hints }) {
  const byId = new Map(registry.sites.map((s) => [s.id, s])); const added = { sites: 0, rows: 0 }
  for (const f of leaders.fields) for (const person of f.people) {
    for (const s of sitesOf(leaders.people[person.slug], person.slug)) {
      if (!byId.has(s.id)) { const site = { id: s.id, name: s.name, host: s.host, url: s.url, kind: 'source', domain: person.domain, status: s.status }; registry.sites.push(site); byId.set(s.id, site); added.sites++ }
      const list = (sources.sites[s.id] ??= [])
      if (!list.some((r) => r.section === s.section && new RegExp(`-${person.domain}-\\d+$`).test(r.id))) { list.push({ id: `${s.id}-${person.domain}-${Number(/^\d/.exec(s.section)?.[0] ?? 0)}`, name: s.name, url: s.url, use: s.use, section: s.section, sectionKind: 'person', sourceType: /researched/.test(s.name) ? '🔎 Research' : '📰 Feed', india: false, methodHint: s.hint?.feedUrl ? 'feed' : 'api', rung: null, lastRunAt: null, error: null }); added.rows++ }
      if (s.hint) hints.sites[s.id] = { ...(hints.sites[s.id] ?? {}), ...s.hint }
    }
  }
  registry.sites.sort((a, b) => a.id.localeCompare(b.id))
  return added
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const regPath = join(KIT, 'websites.json'); const srcPath = join(ROOT, 'resources/website-scraper-sources.json'); const hintPath = join(KIT, 'hints.json')
  const registry = read(regPath); const sources = read(srcPath); const hints = read(hintPath); const leaders = collect()
  // Rebuilt from the researched files every time (the ids of the rows are stable: website + person + card number), so a changed rule never leaves an old entry behind.
  registry.sites = registry.sites.filter((x) => !x.id.startsWith('wl-')); for (const k of Object.keys(sources.sites)) if (k.startsWith('wl-')) delete sources.sites[k]; for (const k of Object.keys(hints.sites)) if (k.startsWith('wl-')) delete hints.sites[k]
  const added = merge({ leaders, registry, sources, hints })
  const isLeader = (id) => id.startsWith('wl-'); const sourceIds = new Set(registry.sites.filter((s) => s.kind === 'source').map((s) => s.id))
  const rows = Object.entries(sources.sites).filter(([id]) => sourceIds.has(id)).reduce((n, [, l]) => n + l.length, 0)
  const uniqueUrls = new Set(Object.entries(sources.sites).filter(([id]) => sourceIds.has(id)).flatMap(([, l]) => l.map((r) => r.url))).size
  registry.stats = { ...registry.stats, sourceRows: rows, uniqueUrls, hosts: registry.sites.filter((s) => s.kind === 'source').length }
  writeFileSync(regPath, JSON.stringify(registry, null, 2) + '\n'); writeFileSync(srcPath, JSON.stringify(sources, null, 2) + '\n'); writeFileSync(hintPath, JSON.stringify(hints, null, 2) + '\n')
  writeFileSync(join(ROOT, 'resources/world-leaders.json'), JSON.stringify(leaders) + '\n')
  console.log(`${leaders.fields.reduce((n, f) => n + f.people.length, 0)} people; added ${added.sites} websites and ${added.rows} links (${registry.sites.filter((s) => isLeader(s.id)).length} leader websites in all)`)
}
