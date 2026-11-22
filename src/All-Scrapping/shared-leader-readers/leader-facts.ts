import { contentHash, type PoliteHttp, type ScrapeItem } from '../tester-website-scrapers/shared-website-scraper'
import { dataOf, type LeaderKind, type LeadersFile } from './leader-data'

/** The three researched cards of a person: which kinds of entries each one shows, and the label of each kind. */
const SHOWS: Record<string, LeaderKind[]> = { life: ['life', 'money'], business: ['business'], study: ['study'], overview: ['overview'], funding: ['funding', 'growth'], team: ['team'] }
const LABEL: Record<LeaderKind, string> = { life: 'Life', money: 'Money (estimate)', business: 'Business', study: 'Studies', overview: 'Overview', funding: 'Funding', growth: 'Growth (estimate)', team: 'Team' }
/** `wl-<person>-<kind>` (World Leaders) or `wc-<company>-<kind>` (World Companies). */
export const parseLeaderSite = (siteId: string): { prefix: string; slug: string; kind: string } | null => { const m = /^(wl|wc)-(.+)-(life|business|study|views|hn|overview|funding|team)$/.exec(siteId); return m ? { prefix: m[1]!, slug: m[2]!, kind: m[3]! } : null }

/**
 * What was researched about one person for one card, year by year from birth: dated entries (with the year as their number) and the undated facts. Every item links the public page it comes from.
 * It reads the researched file, not the network: a refresh is `node scripts/enrich-leaders.mjs`.
 */
export async function scrape(_http: PoliteHttp, siteId: string, sourceId = siteId, now: () => number = Date.now, data?: LeadersFile): Promise<ScrapeItem[]> {
  const id = parseLeaderSite(siteId); const p = id && (data ?? dataOf(id.prefix)).people[id.slug]; if (!id || !p || !SHOWS[id.kind]) return []
  const kinds = SHOWS[id.kind]!; const stamp = new Date(now()).toISOString(); const items: ScrapeItem[] = []
  const base = { sourceId, siteId, fetchedAt: stamp }
  if ((id.kind === 'life' || id.kind === 'overview') && p.about && p.aboutSource) items.push({ ...base, title: `About ${p.name}`, url: p.aboutSource, publishedAt: null, snippet: p.about.slice(0, 280), hash: contentHash([siteId, 'about']), tag: 'About', author: 'Wikipedia' })
  for (const e of p.timeline.filter((t) => kinds.includes(t.kind))) items.push({ ...base, title: e.title, url: e.source, publishedAt: `${String(e.year).padStart(4, '0')}-01-01T00:00:00Z`, snippet: e.note ?? '', hash: contentHash([siteId, String(e.year), e.title]), metric: { label: 'year', value: String(e.year) }, tag: LABEL[e.kind] })
  for (const f of p.facts.filter((t) => kinds.includes(t.kind))) items.push({ ...base, title: f.title, url: f.source, publishedAt: null, snippet: '', hash: contentHash([siteId, f.title]), tag: LABEL[f.kind] })
  return items
}
export default scrape
