import { contentHash, type PoliteHttp, type ScrapeItem } from '../tester-website-scrapers/shared-website-scraper'
import { parseLeaderSite } from './leader-facts'
import { loadLeaders, type LeadersFile } from './leader-data'

/** The latest edits of the person's Wikipedia article (the official MediaWiki API): what people just changed about them. */
export async function scrape(http: PoliteHttp, siteId: string, sourceId = siteId, now: () => number = Date.now, data: LeadersFile = loadLeaders()): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const id = parseLeaderSite(siteId); const p = id && data.people[id.slug]; if (!p?.wikipedia) return []
  const title = encodeURIComponent(p.wikipedia.replace(/ /g, '_'))
  const res = await http.get(`https://en.wikipedia.org/w/api.php?action=query&prop=revisions&titles=${title}&rvlimit=15&rvprop=timestamp%7Cuser%7Ccomment%7Cids&format=json&formatversion=2`, { timeoutMs: 20_000 })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `Wikipedia answered ${res.status}.` }
  if (res.status >= 400) return []
  const stamp = new Date(now()).toISOString()
  const revs = (JSON.parse(res.body) as { query?: { pages?: Array<{ revisions?: Array<{ revid: number; timestamp: string; user?: string; comment?: string }> }> } }).query?.pages?.[0]?.revisions ?? []
  return revs.map((r) => ({ title: `${r.user ?? 'Someone'}: ${(r.comment ?? '').replace(/\/\*|\*\//g, '').trim() || '(no summary)'}`.slice(0, 160), url: `https://en.wikipedia.org/w/index.php?title=${title}&diff=prev&oldid=${r.revid}`, publishedAt: r.timestamp, snippet: `An edit of the ${p.name} article on Wikipedia.`, sourceId, siteId, hash: contentHash([siteId, String(r.revid)]), fetchedAt: stamp, tag: 'Wikipedia edit' }))
}
export default scrape
