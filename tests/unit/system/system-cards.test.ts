import { describe, expect, it } from 'vitest'
import { createFollowing } from '../../../src/main/collections/following'
import { createScrapingHandlers } from '../../../src/main/collections/scraping-handlers'
import { createSystemCards } from '../../../src/main/system/system-cards'
import { buildSystemData } from '../../../src/main/system/system-tree'

const data = buildSystemData()
const card = [...data.cards.values()].find((c) => c.domainName === 'Physics' && c.section === 'News and magazines')!
const mem = () => { const m = new Map<string, string>(); return { m, read: async (k: string) => m.get(k) ?? null, write: async (k: string, t: string) => { m.set(k, t) } } }
const setup = () => {
  const io = mem(); const system = createSystemCards(data, io)
  const store: any = { listProjects: async () => [], upsertProject: async () => { throw new Error('a system card is never saved in the project store') } }
  return { io, system, h: createScrapingHandlers(store, () => undefined, system), store }
}

describe('system cards', () => {
  it('start with every website of their section on, and count only those', async () => {
    const { h } = setup()
    const v: any = await h.view(card.id)
    expect(v.value.domains[card.domain]).toEqual({ on: card.siteIds.length, total: card.siteIds.length })
    const sites: any = await h.sites({ projectId: card.id, domain: card.domain })
    expect(sites.value.map((s: any) => s.id).sort()).toEqual(card.siteIds); expect(sites.value.every((s: any) => s.on)).toBe(true)
  })
  it('one website can be switched off and is remembered; a domain switch means all of the section', async () => {
    const { h, io } = setup(); const id = card.siteIds[0]
    let v: any = await h.toggle({ projectId: card.id, key: `s:${id}`, on: false })
    expect(v.value.domains[card.domain].on).toBe(card.siteIds.length - 1)
    expect(JSON.parse(io.m.get('system.json')!).cards[card.id][`s:${id}`]).toBe('off')
    v = await h.toggle({ projectId: card.id, key: `d:${String(card.domain).padStart(3, '0')}`, on: false })
    expect(v.value.domains[card.domain].on).toBe(0)
    v = await h.toggle({ projectId: card.id, key: 'g:01', on: true })
    expect(v.value.domains[card.domain].on).toBe(card.siteIds.length)
  })
  it('never touches the normal project store, and refuses an unknown card', async () => {
    const { h } = setup()
    await expect(h.toggle({ projectId: card.id, key: 'g:01', on: true })).resolves.toMatchObject({ ok: true })
    expect(((await h.view('sys-999-nothing')) as any).ok).toBe(false)
  })
  it('feeds the card Dashboard and Agent from its own websites only', async () => {
    const { system } = setup(); const first = card.siteIds[0]
    const svc: any = { items: async (id: string) => (id === first ? [{ title: 'Cosmic news', url: 'https://x.org/c', publishedAt: null, snippet: '', fetchedAt: new Date().toISOString() }] : []), refresh: (x: string[]) => x.length, listDomain: async () => [] }
    const f = createFollowing({ store: { listProjects: async () => [] }, service: () => svc, scopeOn: () => () => true, toggle: async () => undefined, system })
    const r: any = await f.feed({ projectId: card.id })
    expect(r.value.followed).toBe(card.siteIds.length); expect(r.value.items.map((i: any) => i.title)).toEqual(['Cosmic news'])
    expect(((await f.ask({ projectId: card.id, message: 'how many sites do I follow' })) as any).value).toContain('You follow')
  })
})
