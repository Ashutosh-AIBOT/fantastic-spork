import { describe, expect, it, vi } from 'vitest'
import { askSite, factsOf, type AskCtx } from '../../../src/main/website-scrapers/ask'

const now = Date.parse('2026-11-21T12:00:00Z')
const detail = { id: 'demo', name: 'Demo Site', host: 'demo.example.org', url: 'https://demo.example.org', domain: 31, on: true, running: false, health: { health: 'degraded' as const, reason: 'Read through the listing fallback' }, lastRun: { at: now - 3_600_000, outcome: 'ok' as const, rung: 'listing', items: 9, newItems: 2, durationMs: 900 }, nextRunAt: now + 7_200_000, itemCount: 9,
  stats: { total: 9, new7d: [2, 0, 1, 0, 0, 0, 0], day: '2026-11-21', lastNewAt: now, lastRunAt: now, rung: 'listing', health: 'degraded' as const }, learned: { noFeed: true, rung: 'listing' }, rule: { timesPerDay: 1, windowStartHour: 6, windowEndHour: 22, from: 'default' as const }, adaptive: true }
const items = [{ title: 'Story one', url: 'https://demo.example.org/1', publishedAt: '2026-11-21', fetchedAt: '2026-11-21T10:00:00Z', snippet: '' }]
const runs = [{ at: now - 3_600_000, outcome: 'ok' as const, rung: 'listing', items: 9, newItems: 2, durationMs: 900 }, { at: now - 86_400_000, outcome: 'blocked' as const, rung: null, items: 0, newItems: 0, durationMs: 50, reason: 'The site answered 403.' }]
const make = (message: string, over: Partial<AskCtx> = {}): AskCtx => ({ message, detail, items, runs, now, act: { runNow: vi.fn(async () => undefined), setOn: vi.fn(async () => undefined), setTimes: vi.fn(async () => undefined) }, ...over })

describe('the agent of one website', () => {
  it('answers what is new, how it is doing, when it is read next and how many are stored, from the stored data only', async () => {
    expect(await askSite(make('what is new today?'))).toContain('Story one'); expect(await askSite(make('what is new'))).toContain('https://demo.example.org/1')
    const why = await askSite(make('why did it fail?')); expect(why).toContain('degraded'); expect(why).toContain('The site answered 403.')
    expect(await askSite(make('when is the next read'))).toContain('in 2 h'); expect(await askSite(make('how many are stored'))).toContain('9 stored')
    expect(await askSite(make('hello there'))).toContain('I can tell what is new')
  })
  it('does the actions it is asked for and says so', async () => {
    const c = make('read it now'); expect(await askSite(c)).toContain('Reading Demo Site now'); expect(c.act.runNow).toHaveBeenCalled()
    const off = make('please turn it off'); expect(await askSite(off)).toContain('switched off'); expect(off.act.setOn).toHaveBeenCalledWith(false)
    const times = make('read it 3 times a day'); expect(await askSite(times)).toContain('3 a day'); expect(times.act.setTimes).toHaveBeenCalledWith(3)
  })
  it('with an AI it is given only the facts of the website; a failing or empty AI falls back to the plain answer', async () => {
    const chat = vi.fn(async () => 'It had 2 new items an hour ago.')
    expect(await askSite(make('tell me a summary', { chat }))).toBe('It had 2 new items an hour ago.')
    const sys = (chat.mock.calls[0] as unknown as [Array<{ role: string; content: string }>])[0][0].content
    expect(sys).toContain('Answer ONLY from the facts'); expect(sys).toContain('Demo Site (demo.example.org)'); expect(sys).toContain('Story one')
    expect(await askSite(make('what is new', { chat: async () => { throw new Error('no key') } }))).toContain('Story one'); expect(await askSite(make('what is new', { chat: async () => null }))).toContain('Story one')
  })
  it('the facts say what is not known', () => { expect(factsOf({ detail: { ...detail, lastRun: null, learned: {}, stats: null, itemCount: 0 }, items: [], runs: [] }, now)).toContain('It has not been read yet.') })
})

describe('the agent of a trending website and of a website that is not read', () => {
  it('lists the top of its ranking with the numbers and the country, newest day first', async () => {
    const ranked = [{ title: 'Grand Theft Auto VI', url: 'https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI', publishedAt: '2026-11-19T00:00:00Z', fetchedAt: '2026-11-20', snippet: '', metric: { label: 'views', value: '750,227' }, rank: 3, tag: 'EN' }, { title: 'Old page', url: 'https://en.wikipedia.org/wiki/Old', publishedAt: '2026-11-18T00:00:00Z', fetchedAt: '2026-11-19', snippet: '', metric: { label: 'views', value: '1' }, rank: 1, tag: 'EN' }]
    const out = await askSite(make('what is the most viewed today?', { items: ranked }))
    expect(out).toContain('Top in EN'); expect(out).toContain('#3 Grand Theft Auto VI — 750,227 views [EN]'); expect(out.indexOf('Grand Theft')).toBeLessThan(out.indexOf('Old page'))
  })
  it('a blocked or tool-only website says why it is not read, and its facts say so to an AI', async () => {
    const blocked = { ...detail, reason: 'Blocked: robots.txt disallows all automated reading.' }
    expect(await askSite(make('what is new?', { detail: blocked }))).toContain('is not read. Blocked: robots.txt')
    expect(factsOf({ detail: blocked, items: [], runs: [] }, now)).toContain('It is NOT read: Blocked: robots.txt')
  })
})
