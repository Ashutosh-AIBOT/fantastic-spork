import { summarize, toggle, siteOn, type Overrides } from '../../shared/scraping'
import type { ScrapingView } from '../../shared/contracts/collections'
import { scopeIndex } from '../collections/scraping-handlers'

const FILE = 'scope.json'
const KEY = /^(g:\d{2}|d:\d{3}|s:[a-z0-9-]+)$/

/** The global on/off of websites: which ones the app fetches at all. Same rules as a card's (shared/scraping), kept in one small file. */
export async function createGlobalScope(io: { read(k: string): Promise<string | null>; write(k: string, t: string): Promise<void> }) {
  let overrides: Overrides = {}
  try { overrides = (JSON.parse((await io.read(FILE)) ?? '{}') as { overrides?: Overrides }).overrides ?? {} } catch { overrides = {} }
  const view = (): ScrapingView => ({ projectId: 'global', overrides, ...summarize(overrides, scopeIndex()) })
  return {
    on: (siteId: string): boolean => siteOn(overrides, scopeIndex(), siteId),
    anyOn: (): boolean => Object.values(overrides).includes('on'),
    view,
    async toggle(key: unknown, on: unknown): Promise<ScrapingView> {
      if (typeof key !== 'string' || !KEY.test(key)) throw new Error('That is not a website, domain or group.')
      overrides = toggle(overrides, scopeIndex(), key, on === true)
      await io.write(FILE, JSON.stringify({ overrides }))
      return view()
    }
  }
}
export type GlobalScope = Awaited<ReturnType<typeof createGlobalScope>>
