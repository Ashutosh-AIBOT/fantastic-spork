import type { PoliteHttp } from '../tester-website-scrapers/shared-website-scraper'
import { boardSites } from '../shared-leader-readers'
import { readCoinInfo, readFearGreed, readSpot, readTicker } from './crypto'
import type { Ctx, Out } from './common'
import { readConfs } from './events'
import { readFx } from './fx'
import { readGdelt } from './gdelt'
import { readTrend } from './trends'
import { readWorldBank } from './worldbank'

/** The reader named by a website's `ref`: `gdelt:<query>`, `worldbank:<CC>:<indicator>`, `coin:<id>`, `coin-info:<id>`, `spot:<SYM>`, `fear-greed`, `fx:<BASE>:<list>`, `trend:<kind>`, `confs:<topic>`. */
export async function readRef(ctx: Ctx, ref: string): Promise<Out> {
  const [kind, ...rest] = ref.split(':'); const arg = rest.join(':')
  switch (kind) {
    case 'gdelt': return readGdelt(ctx, arg)
    case 'worldbank': return readWorldBank(ctx, rest[0]!, rest[1]!)
    case 'coin': return readTicker(ctx, arg)
    case 'coin-info': return readCoinInfo(ctx, arg)
    case 'spot': return readSpot(ctx, arg)
    case 'fear-greed': return readFearGreed(ctx)
    case 'fx': return readFx(ctx, rest[0]!, rest[1]!)
    case 'trend': return readTrend(ctx, arg)
    case 'confs': return readConfs(ctx, arg)
    default: return []
  }
}
/** One reader for every API website of the four board users: it asks the user's file which one this website is (by the prefix of its id). */
export async function scrape(http: PoliteHttp, siteId: string, sourceId = siteId, now: () => number = Date.now): Promise<Out> {
  const m = /^([a-z]{2})-(.+)$/.exec(siteId); const ref = m ? boardSites(m[1]!)[m[2]!]?.ref : undefined
  return ref ? readRef({ http, siteId, sourceId, now }, ref) : []
}
export default scrape
