import type { FeedItem, ScrapingFeed, ScrapingFeedRequest } from '../../shared/contracts/collections'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { hintOf, registry, type ScraperService } from '../../All-Scrapping/tester-website-scrapers/shared-website-scraper'
import { rowMetaOf } from './scraping-handlers'

const nameOf = new Map(registry.sites.map((s) => [s.id, s.name]))
const statusOf = new Map(registry.sites.map((s) => [s.id, s.status]))
const mark = (i: FeedItem): string => `${i.rank ? `#${i.rank} ` : ''}${i.title}${i.metric ? ` — ${i.metric.value} ${i.metric.label}` : ''}${i.tag ? ` [${i.tag}]` : ''} (${i.site}, ${i.at.slice(0, 10)}) ${i.url}`
const ago = (t: number | null | undefined, now: number): string => { if (!t) return 'never'; const m = Math.round((now - t) / 60000); return m < 60 ? `${Math.max(0, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }

/** Everything a card knows, as plain lines for its agent: the websites of its section (what each really gives or why it is not read, health, numbers), what is on top right now (the rankings) and the newest articles. The agent may speak only from this. */
export async function cardFacts(p: DashboardProject, rowIds: readonly string[], d: { svc: ScraperService | null; feed: (req: Omit<ScrapingFeedRequest, 'projectId'>) => Promise<ScrapingFeed>; now: number }): Promise<string> {
  const hosts = [...new Set(rowIds.map((r) => rowMetaOf(r)?.host).filter((h): h is string => Boolean(h)))]
  const stats = (await d.svc?.stats(hosts)) ?? {}
  const sites = hosts.map((h) => {
    const hint = hintOf(h); const st = stats[h]; const off = statusOf.get(h) === 'blocked' || statusOf.get(h) === 'tool'
    return `- ${nameOf.get(h) ?? h}: ${off ? `NOT READ. ${hint?.reason ?? 'It refuses or has no public data.'}` : `${hint?.note ? `${hint.note}. ` : ''}${st ? `${st.total} stored, ${st.new7d[0]} new today, ${st.health}, last read ${ago(st.lastRunAt, d.now)}` : 'not read yet'}`}`
  })
  const ranked = await d.feed({ ranked: true, limit: 200 }); const groups = new Map<string, FeedItem[]>()
  for (const i of ranked.items) groups.set(`${i.site}${i.tag ? ` · ${i.tag}` : ''}`, [...(groups.get(`${i.site}${i.tag ? ` · ${i.tag}` : ''}`) ?? []), i])
  const latest = await d.feed({ limit: 25 })
  return [`Card: ${p.name}. It follows ${hosts.length} websites.`, `Websites:\n${sites.join('\n') || '- none'}`,
    `What is on top right now (the newest list of each ranking):\n${[...groups.entries()].map(([k, l]) => `${k}:\n${l.slice(0, 10).map(mark).join('\n')}`).join('\n\n') || '- nothing stored yet'}`,
    `Newest articles and posts:\n${latest.items.filter((i) => !i.rank).slice(0, 15).map(mark).join('\n') || '- none'}`].join('\n\n')
}
