import { contentHash, type PoliteHttp, type ScrapeItem } from '../tester-website-scrapers/shared-website-scraper'
import { loadLeaders, type LeaderKind, type LeadersFile } from './leader-data'

/** The three researched cards of a person: which kinds of entries each one shows, and the label of each kind. */
const SHOWS: Record<string, LeaderKind[]> = { life: ['life', 'money'], business: ['business'], study: ['study'] }
const LABEL: Record<LeaderKind, string> = { life: 'Life', money: 'Money (estimate)', business: 'Business', study: 'Studies' }
export const parseLeaderSite = (siteId: string): { slug: string; kind: string } | null => { const m = /^wl-(.+)-(life|business|study|views|edits|hn)$/.exec(siteId); return m ? { slug: m[1]!, kind: m[2]! } : null }

/**
 * What was researched about one person for one card, year by year from birth: dated entries (with the year as their number) and the undated facts. Every item links the public page it comes from.
 * It reads the researched file, not the network: a refresh is `node scripts/enrich-leaders.mjs`.
 */
export async function scrape(_http: PoliteHttp, siteId: string, sourceId = siteId, now: () => number = Date.now, data: LeadersFile = loadLeaders()): Promise<ScrapeItem[]> {
  const id = parseLeaderSite(siteId); const p = id && data.people[id.slug]; if (!id || !p || !SHOWS[id.kind]) return []
  const kinds = SHOWS[id.kind]!; const stamp = new Date(now()).toISOString(); const items: ScrapeItem[] = []
  const base = { sourceId, siteId, fetchedAt: stamp }
  if (id.kind === 'life' && p.about && p.aboutSource) items.push({ ...base, title: `About ${p.name}`, url: p.aboutSource, publishedAt: null, snippet: p.about.slice(0, 280), hash: contentHash([siteId, 'about']), tag: 'About', author: 'Wikipedia' })
  for (const e of p.timeline.filter((t) => kinds.includes(t.kind))) items.push({ ...base, title: e.title, url: e.source, publishedAt: `${String(e.year).padStart(4, '0')}-01-01T00:00:00Z`, snippet: e.note ?? '', hash: contentHash([siteId, String(e.year), e.title]), metric: { label: 'year', value: String(e.year) }, tag: LABEL[e.kind] })
  for (const f of p.facts.filter((t) => kinds.includes(t.kind))) items.push({ ...base, title: f.title, url: f.source, publishedAt: null, snippet: '', hash: contentHash([siteId, f.title]), tag: LABEL[f.kind] })
  return items
}
export default scrape
