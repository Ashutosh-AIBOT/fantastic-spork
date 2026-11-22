import { describe, expect, it } from 'vitest'
import { readRef } from '../../../../src/All-Scrapping/shared-board-readers/boards'
import type { Ctx } from '../../../../src/All-Scrapping/shared-board-readers/common'
import { fmt } from '../../../../src/All-Scrapping/shared-board-readers/common'

const T = Date.parse('2026-11-22T12:00:00Z')
const ctx = (body: unknown, status = 200): Ctx => ({ http: { get: async () => ({ status, body: typeof body === 'string' ? body : JSON.stringify(body) }) } as never, siteId: 'cn-x', sourceId: 'cn-x', now: () => T })
type Row = { title: string; url: string; publishedAt: string | null; metric?: { label: string; value: string }; hash: string }
const run = async (ref: string, body: unknown, status = 200): Promise<Row[]> => { const r = await readRef(ctx(body, status), ref); return (Array.isArray(r) ? r : r.items) as never }

describe('board readers', () => {
  it('GDELT: English articles with their time and site, without repeats', async () => {
    const a = { url: 'https://n.test/1', title: ' Crime up ', seendate: '20261122T101500Z', domain: 'n.test', sourcecountry: 'India' }
    const out = await run('gdelt:India crime', { articles: [a, a, { ...a, url: 'https://n.test/2', title: 'Police' }] })
    expect(out.map((i) => i.title)).toEqual(['Crime up', 'Police']); expect(out[0]!.publishedAt).toBe('2026-11-22T10:15:00Z')
  })
  it('World Bank: the last five years that have a value, with the number as the source states it', async () => {
    const row = (date: string, value: number | null) => ({ indicator: { value: 'GDP (current US$)' }, country: { value: 'India' }, date, value })
    const out = await run('worldbank:IN:NY.GDP.MKTP.CD', [{ page: 1 }, [row('2024', null), row('2023', 3.55e12), row('2022', 3.35e12)]])
    expect(out.map((i) => i.title)).toEqual(['GDP (current US$): 3.55 trillion (2023)', 'GDP (current US$): 3.35 trillion (2022)']); expect(out[0]!.metric).toEqual({ label: 'GDP (current US$)', value: '3.55 trillion' })
    expect((await run('worldbank:IN:VC.IHR.PSRC.P5', [{}, [{ indicator: { value: 'Homicides' }, country: { value: 'India' }, date: '2021', value: 2.9 }]]))[0]!.title).toBe('Homicides: 2.90 (2021)')
  })
  it('crypto: price with its changes, about, spot and fear and greed', async () => {
    const tick = { name: 'Bitcoin', symbol: 'BTC', rank: 1, circulating_supply: 20115716, max_supply: 21000000, last_updated: '2026-11-22T11:59:00Z', quotes: { USD: { price: 59953.1, percent_change_24h: 3.6, percent_change_1h: 0.1, percent_change_7d: -2, percent_change_30d: 5, percent_change_1y: 40, volume_24h: 3e10, market_cap: 1.2e12, ath_price: 126000, percent_from_price_ath: -52 } } }
    const [p] = await run('coin:btc-bitcoin', tick); expect(p!.title).toBe('Bitcoin (BTC): $59,953.10 · 24h +3.60%'); expect(p!.metric!.value).toBe('$59,953.10')
    const noSupply = await run('coin:btc-bitcoin', { ...tick, circulating_supply: undefined, max_supply: undefined }); expect(noSupply[0]!.title).toContain('$59,953.10') // a missing field is left out, never an error
    const info = await run('coin-info:btc-bitcoin', { name: 'Bitcoin', symbol: 'BTC', description: 'Peer to peer cash', started_at: '2009-01-03T00:00:00Z', team: [{}, {}], whitepaper: { link: 'https://w.test/p.pdf' } })
    expect(info.map((i) => i.title)).toEqual(['About Bitcoin (BTC): since 2009-01-03 · 2 team members listed', 'Bitcoin whitepaper'])
    expect((await run('spot:BTC', { data: { amount: '59931.595' } }))[0]!.title).toBe('BTC on Coinbase: $59,931.60')
    expect((await run('fear-greed', { data: [{ value: '11', value_classification: 'Extreme Fear', timestamp: '1795305600' }] }))[0]!.title).toBe('Crypto Fear and Greed: 11 (Extreme Fear)')
  })
  it('currency rates, trending lists and conference calendars', async () => {
    expect((await run('fx:USD:INR,EUR', { date: '2026-11-21', rates: { INR: 84.5, EUR: 0.92 } })).map((i) => i.title)).toEqual(['1 USD = 84.5 INR (2026-11-21)', '1 USD = 0.92 EUR (2026-11-21)'])
    expect((await run('trend:hn-front', { hits: [{ objectID: '1', title: 'A', points: 300, num_comments: 5, created_at: '2026-11-22T08:00:00Z' }] }))[0]).toMatchObject({ title: 'A', url: 'https://news.ycombinator.com/item?id=1' })
    expect((await run('trend:hf-models', [{ id: 'a/b', likes: 5, trendingScore: 90, pipeline_tag: 'text-generation' }]))[0]!.title).toBe('a/b (text-generation)')
    const conf = await run('confs:data', [{ name: 'DataConf', url: 'https://d.test', startDate: '2026-12-02', endDate: '2026-12-03', city: 'Berlin', country: 'Germany', cfpEndDate: '2026-10-01' }])
    expect(conf[0]!.title).toBe('DataConf · 2026-12-02 to 2026-12-03 · Berlin, Germany')
  })
  it('a refusal is reported as blocked, an error or an unknown reader gives nothing, numbers are formatted', async () => {
    expect(await readRef(ctx('', 429), 'gdelt:x')).toMatchObject({ blocked: expect.stringContaining('429') }); expect(await run('gdelt:x', '', 500)).toEqual([]); expect(await run('nothing:x', {})).toEqual([])
    expect([fmt(59953.1), fmt(0.00001234), fmt(2.5e9)]).toEqual(['59,953.10', '0.00001234', '2.50 billion'])
  })
})
