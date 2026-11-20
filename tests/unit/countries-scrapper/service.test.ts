import { describe, expect, it } from 'vitest'
import { createCountryService, DEFINITIONS, INDICATORS } from '../../../src/All-Scrapping/countries-scrapper'
import { COUNTRIES } from '../../../src/shared/countries'

const mem = () => { const m = new Map<string, string>(); return { m, read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) } } }
const bankBody = (value: number) => JSON.stringify([{ page: 1 }, [{ country: { id: 'IN' }, date: '2024', value }, { country: { id: 'US' }, date: '2024', value: value + 1 }, { country: { id: '1W' }, date: '2024', value: value + 2 }, { country: { id: 'ZZ' }, date: '2024', value: null }]])
const get = async (url: string): Promise<string> => {
  if (url.includes('api.worldbank.org')) return bankBody(70)
  if (url.includes('open.er-api.com')) return JSON.stringify({ result: 'success', time_last_update_utc: 'Fri, 20 Nov 2026 00:02:32 +0000', rates: { USD: 1, INR: 90, EUR: 0.9, GBP: 0.8 } })
  if (url.includes('XAU')) return JSON.stringify({ price: 3100, updatedAt: '2026-11-20T11:13:06Z' })
  if (url.includes('XAG')) return JSON.stringify({ price: 31, updatedAt: '2026-11-20T11:13:06Z' })
  throw new Error('unexpected ' + url)
}
const noWait = async (): Promise<void> => undefined

describe('countries scrapper', () => {
  it('has one definition and one file for each of the 195 countries, with a currency and a capital', () => {
    expect(DEFINITIONS).toHaveLength(195); expect(new Set(DEFINITIONS.map((d) => d.code))).toEqual(new Set(COUNTRIES.map((c) => c.code)))
    for (const d of DEFINITIONS) { expect(d.currency, d.code).toMatch(/^[A-Z]{3}$/); expect(d.capital, d.code).toBeTruthy() }
  })
  it('fetches everything once, and one file per country holds its money and indicators', async () => {
    const io = mem(); const s = createCountryService({ io, get, now: () => Date.parse('2026-11-20T12:00:00Z'), pause: noWait })
    const r = await s.refresh()
    expect(r.countries).toBe(195); expect(r.failed).toEqual([]); expect(io.m.size).toBe(197) // 195 countries + the world + status
    const india = (await s.get('IN'))!
    expect(india.money.currency).toBe('INR'); expect(india.money.perUsd).toBe(90); expect(india.money.perEur).toBeCloseTo(100, 5)
    expect(india.money.goldPerGramLocal).toBeCloseTo((3100 / 31.1034768) * 90, 4); expect(india.money.silverUsdPerOz).toBe(31)
    expect(india.indicators).toHaveLength(INDICATORS.length); expect(india.indicators[0]).toMatchObject({ id: 'population', date: '2024', value: 70 })
    const world = (await s.get('WORLD'))!
    expect(world.definition.name).toBe('World'); expect(world.indicators[0]).toMatchObject({ id: 'population', value: 72 }); expect(world.money.goldPerGramLocal).toBeCloseTo(3100 / 31.1034768, 4)
    expect((await s.get('XX'))).toBeNull()
  })
  it('before the first refresh a country shows its facts only, with nothing guessed', async () => {
    const s = createCountryService({ io: mem(), get, pause: noWait }); const c = (await s.get('FR'))!
    expect(c.definition.capital).toBe('Paris'); expect(c.updatedAt).toBeNull(); expect(c.indicators).toEqual([]); expect(c.money.perUsd).toBeNull()
  })
  it('keeps going when some sources fail and says which, and fails only when nothing at all could be fetched', async () => {
    const io = mem(); const half: typeof get = async (u) => { if (u.includes('XAU') || u.includes('worldbank')) throw new Error('down'); return get(u) }
    const r = await createCountryService({ io, get: half, pause: noWait }).refresh()
    expect(r.failed).toContain('metals'); expect(r.failed).toContain('population'); expect((await createCountryService({ io, get: half, pause: noWait }).get('IN'))!.money.perUsd).toBe(90)
    await expect(createCountryService({ io: mem(), get: async () => { throw new Error('offline') }, pause: noWait }).refresh()).rejects.toThrow(/Nothing could be fetched/)
  })
  it('refreshes at most once a day', async () => {
    let t = Date.parse('2026-11-20T00:00:00Z'); const io = mem(); const s = createCountryService({ io, get, now: () => t, pause: noWait })
    expect(await s.tick()).toBe(true); t += 3_600_000; expect(await s.tick()).toBe(false); t += 24 * 3_600_000; expect(await s.tick()).toBe(true)
  })
})
