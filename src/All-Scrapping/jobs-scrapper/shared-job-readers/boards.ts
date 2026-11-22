import type { PoliteHttp, ScrapeItem } from '../../tester-website-scrapers/shared-website-scraper'
import { jobSites } from '../../shared-leader-readers'
import { readBoard } from './ats'

/** The reader of a company board site: it asks `resources/world-jobs.json` which board and company this website is (`greenhouse:stripe`). */
export async function scrape(http: PoliteHttp, siteId: string, sourceId = siteId, now: () => number = Date.now): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const ref = jobSites()[siteId.replace(/^jb-/, '')]?.ref
  return ref ? readBoard(http, ref, siteId, sourceId, now) : []
}
export default scrape
