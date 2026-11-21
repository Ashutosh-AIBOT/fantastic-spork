import { describe, expect, it } from 'vitest'
import { createGenericScraper, createLatestStore, createScraperService, wall, type PoliteHttp, type SiteSummaryRecord } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'
import { registry } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'
import { createGlobalScope } from '../../../src/main/website-scrapers/scope'

const mem = () => { const m = new Map<string, string>(); return { m, read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) }, list: async (p: string) => [...m.keys()].filter((k) => k.startsWith(p)), remove: async (k: string) => { m.delete(k) } } }
const page = (url: string, body: string): PoliteHttp => ({ get: async () => ({ status: 200, body, finalUrl: url, contentType: 'text/html' }) })
const ctx = (http: PoliteHttp) => ({ http, now: () => 1, signal: new AbortController().signal, site: {} as never, source: {} as never, config: {} as never })
const site = { id: 'ex', url: 'https://ex.org/' }

describe('no login, no check: such a site is not read', () => {
  it('detects a login redirect, a human check and a login form', () => {
    expect(wall('https://ex.org/login?next=/', '<html/>')).toMatch(/login/)
    expect(wall('https://ex.org/', '<title>Just a moment...</title>')).toMatch(/human check/)
    expect(wall('https://ex.org/', '<div class="g-recaptcha captcha"></div>')).toMatch(/human check/)
    expect(wall('https://ex.org/', '<form><input type="password"></form><a>x</a>')).toMatch(/login form/)
    expect(wall('https://ex.org/', '<main>' + '<a href="/a">x</a>'.repeat(20) + '</main>')).toBeNull()
  })
  it('the generic reader reports it as blocked and reads nothing', async () => {
    const r = await createGenericScraper(site).scrape(ctx(page('https://ex.org/signin', '<html></html>')))
    expect(r.health).toBe('blocked'); expect(r.items).toEqual([]); expect(r.reason).toMatch(/login/)
  })
})

describe('service hardening', () => {
  const pool: SiteSummaryRecord[] = [{ id: 'a', name: 'A', host: 'a.org', url: 'https://a.org', kind: 'source', domain: 3, status: 'pending' }]
  const setup = (t = { v: Date.parse('2026-11-20T08:00:00') }) => {
    const io = mem(); const store = createLatestStore(io)
    return { io, store, t, svc: createScraperService({ http: {} as PoliteHttp, store, sink: () => {}, suiteId: 'x', now: () => t.v, sites: [], pool, scopeOn: () => true, load: async () => { throw new Error('n/a') }, settings: { read: async () => null, write: async () => undefined } }) }
  }
  it('a site that refused is left alone for a week', async () => {
    const { store, svc, t } = setup()
    await store.addRun('a', { at: t.v - 86_400_000, outcome: 'blocked', rung: null, items: 0, newItems: 0, durationMs: 1 })
    expect(await svc.tick()).toBe(0)
    t.v += 7 * 86_400_000
    expect(await svc.tick()).toBe(1)
  })
  it('clean-up removes only the stored items of the sites named, never anything else', async () => {
    const { io, store, svc } = setup()
    const item = { title: 't', url: 'https://x', publishedAt: null, snippet: '', sourceId: '', siteId: '', hash: 'h', fetchedAt: '2026-11-20T00:00:00Z' }
    await store.putItems('a', [item], 50); await store.putItems('keep', [item], 50); await store.addRun('a', { at: 1, outcome: 'ok', rung: 'feed', items: 1, newItems: 1, durationMs: 1 })
    expect(await svc.prune(new Set(['a']))).toBe(1)
    expect([...io.m.keys()].sort()).toEqual(['items/keep.json', 'runs/a.json'])
  })
})

describe('pause all reading', () => {
  it('stops every website from being read, keeps the choices, and survives a restart', async () => {
    const io = mem(); const a = await createGlobalScope(io)
    await a.toggle('d:003', true)
    const first = registry.sites.find((x) => x.domain === 3)!.id
    expect(a.on(first)).toBe(true)
    expect(a.view().paused).toBe(false)
    expect((await a.pause(true)).paused).toBe(true); expect(a.on(first)).toBe(false); expect(a.chosen(first)).toBe(true)
    const b = await createGlobalScope(io)
    expect(b.view().paused).toBe(true); expect(b.view().overrides).toEqual({ 'd:003': 'on' })
    expect((await b.pause(false)).paused).toBe(false)
  })
})

describe('the schedule machine', () => {
  const pool: SiteSummaryRecord[] = ['fast', 'slow'].map((id): SiteSummaryRecord => ({ id, name: id, host: `${id}.org`, url: `https://${id}.org`, kind: 'source', domain: 3, status: 'pending' }))
  const rules: Record<string, { timesPerDay: number; windowStartHour: number; windowEndHour: number }> = { fast: { timesPerDay: 24, windowStartHour: 0, windowEndHour: 24 }, slow: { timesPerDay: 1, windowStartHour: 9, windowEndHour: 10 } }
  it('reads each website by its own rule and lists the next reads soonest first', async () => {
    const t = { v: Date.parse('2026-11-20T10:30:00') }; const store = createLatestStore(mem())
    for (const id of ['fast', 'slow']) await store.addRun(id, { at: t.v, outcome: 'ok', rung: 'feed', items: 1, newItems: 0, durationMs: 1 })
    const svc = createScraperService({ http: {} as PoliteHttp, store, sink: () => {}, suiteId: 'x', now: () => t.v, sites: [], pool, scopeOn: () => true, scheduleOf: (id) => rules[id], load: async () => { throw new Error('n/a') }, settings: { read: async () => null, write: async () => undefined } })
    const next = await svc.upcoming(5)
    expect(next.map((n) => n.id)).toEqual(['fast', 'slow']); expect(next[0].at).toBeLessThan(t.v + 2 * 3_600_000); expect(next[1].at).toBeGreaterThan(t.v + 12 * 3_600_000)
    t.v += 90 * 60_000
    expect(await svc.tick()).toBe(1)
  })
  it('the global scope keeps rules across a restart and refuses a bad key', async () => {
    const io = mem(); const a = await createGlobalScope(io)
    await a.setRule('d:003', { timesPerDay: 6, windowStartHour: 8, windowEndHour: 20 })
    const first = registry.sites.find((x) => x.domain === 3)!.id
    expect((await createGlobalScope(io)).ruleOf(first)).toMatchObject({ from: 'domain', rule: { timesPerDay: 6 } })
    await expect(a.setRule('nope', null)).rejects.toThrow()
  })
})

describe('a long page is read as far as the limit', () => {
  it('truncates a page when asked, and still refuses an over-long feed or API answer', async () => {
    const { readLimited, BodyTooLargeError } = await import('../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper/http/raw')
    const res = () => new Response('x'.repeat(5000))
    expect((await readLimited(res(), 1000, true)).length).toBeGreaterThanOrEqual(1000); expect((await readLimited(res(), 1000, true)).length).toBeLessThan(5000)
    await expect(readLimited(res(), 1000)).rejects.toBeInstanceOf(BodyTooLargeError)
  })
})
