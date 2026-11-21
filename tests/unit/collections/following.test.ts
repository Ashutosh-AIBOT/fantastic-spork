import { describe, expect, it } from 'vitest'
import { createFollowing, followedByAny } from '../../../src/main/collections/following'
import { registry } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const ids = registry.sites.filter((s) => s.domain === 3).slice(0, 3).map((s) => s.id)
const NOW = Date.parse('2026-11-19T12:00:00Z')
const item = (t: string, fetched: string, pub: string | null = null) => ({ title: t, url: `https://x.org/${t}`, publishedAt: pub, snippet: '', sourceId: '', siteId: '', hash: t, fetchedAt: fetched })
const stored: Record<string, ReturnType<typeof item>[]> = { [ids[0]]: [item('quantum-leap', '2026-11-19T10:00:00Z'), item('old-news', '2026-11-01T10:00:00Z')], [ids[1]]: [item('black-hole', '2026-11-19T11:00:00Z')], [ids[2]]: [item('not-followed', '2026-11-19T11:30:00Z')] }
const project: any = { id: 'p1', scraping: { overrides: { [`s:${ids[0]}`]: 'on', [`s:${ids[1]}`]: 'on' } } }
const svc: any = { items: async (id: string) => stored[id] ?? [], refresh: (x: string[]) => x.length, listDomain: async () => [] }
const make = () => createFollowing({ store: { listProjects: async () => [project] }, service: () => svc, scopeOn: () => () => true, toggle: async () => undefined, now: () => NOW })

describe('following', () => {
  it('shows stored items of followed websites only, newest first, with what is new today', async () => {
    const r: any = await make().feed({ projectId: 'p1' })
    expect(r.value.followed).toBe(2); expect(r.value.total).toBe(3); expect(r.value.newToday).toBe(2)
    expect(r.value.items.map((i: any) => i.title)).toEqual(['black-hole', 'quantum-leap', 'old-news'])
    expect(r.value.items.find((i: any) => i.title === 'not-followed')).toBeUndefined()
  })
  it('searches and filters to new today', async () => {
    const f = make()
    expect(((await f.feed({ projectId: 'p1', q: 'quantum' })) as any).value.items).toHaveLength(1)
    expect(((await f.feed({ projectId: 'p1', newOnly: true })) as any).value.items).toHaveLength(2)
  })
  it('answers a question from the same items, and refuses a card that does not exist', async () => {
    const f = make()
    expect(((await f.ask({ projectId: 'p1', message: 'what is new in physics' })) as any).value).toMatch(/2 new today, 3 stored in Physics/)
    expect(((await f.feed({ projectId: 'zzz' })) as any).ok).toBe(false)
  })
  it('lists every website any card follows, for the scheduler', () => {
    const all = followedByAny([project, { id: 'p2' } as any])
    expect(all).toEqual(new Set([ids[0], ids[1]]))
  })
  it('ranked: only what the websites rank, the newest list of each website and group, in their own order, with the numbers; and the agent answers "what is trending" from it', async () => {
    const r = (title: string, rank: number, fetched: string, tag: string, value: string) => ({ ...item(title, fetched, fetched), rank, tag, metric: { label: 'searches', value } })
    stored[ids[0]] = [r('old-top', 1, '2026-11-18T10:00:00Z', 'US', '1'), r('second', 2, '2026-11-19T10:00:00Z', 'US', '5000+'), r('first', 1, '2026-11-19T10:00:00Z', 'US', '10000+'), r('indian', 1, '2026-11-19T10:00:00Z', 'IN', '200+'), item('plain-post', '2026-11-19T09:00:00Z')]
    const f = make(); const feed: any = (await f.feed({ projectId: 'p1', ranked: true })).ok ? await f.feed({ projectId: 'p1', ranked: true }) : null
    expect(feed.value.items.map((i: any) => `${i.tag}${i.rank}:${i.title}`)).toEqual(['IN1:indian', 'US1:first', 'US2:second']); expect(feed.value.items[1].metric).toEqual({ label: 'searches', value: '10000+' })
    const out = ((await f.ask({ projectId: 'p1', message: 'what is trending now?' })) as any).value as string
    expect(out).toContain('#1 first — 10000+ searches'); expect(out).toContain(', IN)'); expect(out).not.toContain('old-top'); expect(out).not.toContain('plain-post')
  })
})
