import { DEFINITIONS, type CountryDefinition } from '../definitions.generated'
import { INDICATORS } from '../indicators'
import { buildCountry, type CountryData } from './build'
import { fetchBank, fetchMetals, fetchRates, type BankValue, type Get } from './fetch'

const DAY = 24 * 60 * 60 * 1000
/** The whole world, shown like a country: its code is WORLD and the World Bank calls it 1W. */
export const WORLD: CountryDefinition = { code: 'WORLD', name: 'World', continent: '', iso3: 'WLD', currency: 'USD', capital: null, region: null, income: null, lat: null, lon: null }
const STATUS = 'status.json'

export interface CountryIo { read(key: string): Promise<string | null>; write(key: string, text: string): Promise<void> }
export interface CountryService {
  /** One country: its facts, and the data of the last refresh (none yet: only the facts). */
  get(code: string): Promise<CountryData | null>
  /** Fetch everything once and write one file per country. Throws when nothing could be fetched. */
  refresh(): Promise<{ countries: number; at: string; failed: string[] }>
  /** Refresh when the last one is a day old (or there is none). Called every few minutes; does nothing most of the time. */
  tick(): Promise<boolean>
}

/** The daily reader of the countries: the World Bank (economy, health, society, energy), exchange rates and gold and silver; one small file per country. */
export function createCountryService(deps: { io: CountryIo; get: Get; now?: () => number; definitions?: readonly CountryDefinition[]; pause?: (ms: number) => Promise<void> }): CountryService {
  const now = deps.now ?? Date.now; const defs = deps.definitions ?? DEFINITIONS
  const pause = deps.pause ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  let running: Promise<unknown> | null = null
  const fileOf = (code: string): string => `countries/${code}.json`
  return {
    async get(code) {
      const def = code === WORLD.code ? WORLD : defs.find((d) => d.code === code); if (!def) return null
      try { const t = await deps.io.read(fileOf(code)); if (t) return JSON.parse(t) as CountryData } catch { /* no file yet */ }
      return buildCountry(def, new Map(), null, null, null)
    },
    async refresh() {
      const bank = new Map<string, ReadonlyMap<string, BankValue>>(); const failed: string[] = []
      for (const i of INDICATORS) { try { bank.set(i.id, await fetchBank(deps.get, i.wb)) } catch { failed.push(i.id) } await pause(400) }
      const rates = await fetchRates(deps.get).catch(() => { failed.push('rates'); return null })
      const metals = await fetchMetals(deps.get).catch(() => { failed.push('metals'); return null })
      if (bank.size === 0 && !rates && !metals) throw new Error('Nothing could be fetched. Check the internet connection.')
      const at = new Date(now()).toISOString()
      for (const d of defs) await deps.io.write(fileOf(d.code), JSON.stringify(buildCountry(d, bank, rates, metals, at)))
      await deps.io.write(fileOf(WORLD.code), JSON.stringify(buildCountry(WORLD, bank, rates, metals, at, '1W')))
      await deps.io.write(STATUS, JSON.stringify({ at, failed }))
      return { countries: defs.length, at, failed }
    },
    async tick() {
      if (running) return false
      let last = 0; try { last = Date.parse((JSON.parse((await deps.io.read(STATUS)) ?? '{}') as { at?: string }).at ?? '') || 0 } catch { /* none yet */ }
      if (now() - last < DAY) return false
      running = this.refresh().catch(() => undefined).finally(() => { running = null }); await running; return true
    }
  }
}
