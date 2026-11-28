import type { PoliteHttp, ScrapeItem } from '../../tester-website-scrapers/shared-website-scraper'
import { leadSites } from '../../shared-leader-readers'
import { scrape as freelancer } from './freelancer'
import { readIssues } from './github'
import { readThread, type ThreadKind } from './hn-threads'
import { readShow } from './show-hn'

type Out = ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }
/** One reader for every Leads Scrapper API website: it asks `resources/world-leads.json` which one this website is. */
export async function scrape(http: PoliteHttp, siteId: string, sourceId = siteId, now: () => number = Date.now): Promise<Out> {
  const ref = leadSites()[siteId.replace(/^ld-/, '')]?.ref
  if (ref === 'freelancer') return freelancer(http, siteId, sourceId, now)
  if (ref === 'hn-seeking-freelancer' || ref === 'hn-wants-hired') return readThread(http, ref as ThreadKind, siteId, sourceId, now)
  if (ref === 'github-bounty') return readIssues(http, 'bounty', siteId, sourceId, now)
  if (ref === 'github-paid') return readIssues(http, 'paid', siteId, sourceId, now)
  if (ref === 'github-reward') return readIssues(http, 'reward', siteId, sourceId, now)
  if (ref === 'github-grant') return readIssues(http, 'grant', siteId, sourceId, now)
  if (ref === 'hn-show') return readShow(http, siteId, sourceId, now)
  return []
}
export default scrape
