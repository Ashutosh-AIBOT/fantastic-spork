import { describe, expect, it } from 'vitest'
import { createLatestStore, type RunRecord, type ScrapeItem } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const mem = () => { const m = new Map<string, string>(); return { m, io: { read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) } } } }
const item = (n: number, at: string): ScrapeItem => ({ title: `t${n}`, url: `https://x/${n}`, publishedAt: at, snippet: '', sourceId: 's', siteId: 'x', hash: `h${n}`, fetchedAt: '2026-11-18T00:00:00Z' })
const run = (n: number): RunRecord => ({ at: n, outcome: 'ok', rung: 'feed', items: 1, newItems: 1, durationMs: 5 })

describe('latest store', () => {
  it('keeps the newest N, newest first, and counts new items', async () => {
    const { io } = mem(); const s = createLatestStore(io)
    expect(await s.putItems('s', [item(1, '2026-11-01'), item(2, '2026-11-03'), item(3, '2026-11-02')], 2)).toBe(3)
    expect((await s.items('s')).map((i) => i.hash)).toEqual(['h2', 'h3'])
  })
  it('does not duplicate a known item and keeps its first-seen time', async () => {
    const { io } = mem(); const s = createLatestStore(io)
    await s.putItems('s', [item(1, '2026-11-01')], 10)
    const again = { ...item(1, '2026-11-01'), fetchedAt: '2026-11-19T00:00:00Z' }
    expect(await s.putItems('s', [again, item(2, '2026-11-02')], 10)).toBe(1)
    const all = await s.items('s')
    expect(all).toHaveLength(2)
    expect(all.find((i) => i.hash === 'h1')?.fetchedAt).toBe('2026-11-18T00:00:00Z')
  })
  it('keeps only the last 50 runs, newest first', async () => {
    const { io } = mem(); const s = createLatestStore(io)
    for (let i = 1; i <= 60; i++) await s.addRun('x', run(i))
    const runs = await s.runs('x')
    expect(runs).toHaveLength(50); expect(runs[0]!.at).toBe(60); expect(runs[49]!.at).toBe(11)
  })
  it('uses safe file names and survives a damaged file', async () => {
    const { io, m } = mem(); const s = createLatestStore(io)
    await s.putItems('../evil/key', [item(1, '2026-11-01')], 5)
    expect([...m.keys()].every((k) => !k.includes('..') && k.split('/').length === 2)).toBe(true)
    m.set('runs/x.json', '{not json')
    expect(await s.runs('x')).toEqual([])
  })
})
