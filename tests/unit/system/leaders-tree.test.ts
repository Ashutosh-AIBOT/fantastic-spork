import { describe, expect, it } from 'vitest'
import { COMPANIES_IDS, DOMAINS_LORD_IDS, LEADERS_IDS, seedSystem, seedSystemUsers } from '../../../src/main/system/seed'
import { buildCompaniesData, buildLeadersData } from '../../../src/main/system/leaders-tree'
import { asSystemUser, setSpace, setSystemUser, setWorld, systemUserOf, inWorld } from '../../../src/main/world'
import type { SystemData } from '../../../src/main/system/system-tree'
import type { LeadersFile } from '../../../src/All-Scrapping/shared-leader-readers'

const leaders: LeadersFile = { people: {}, fields: [{ key: 'trending-leaders', title: 'Trending Leaders', about: '', people: [{ slug: 'ada', name: 'Ada Lovelace', role: '', country: '', domain: 1000 }, { slug: 'alan', name: 'Alan Turing', role: '', country: '', domain: 1001 }] }, { key: 'ai-leaders', title: 'AI Leaders', about: '', people: [{ slug: 'grace', name: 'Grace Hopper', role: '', country: '', domain: 1002 }] }] }
const rows: Record<string, Array<{ id: string; section: string }>> = {
  'wl-ada-life': [{ id: 'wl-ada-life-1000-1', section: '1. Life story' }], 'wl-ada-news': [{ id: 'wl-ada-news-1000-2', section: '5. News and trending now' }], 'wl-ada-views': [{ id: 'wl-ada-views-1000-3', section: '5. News and trending now' }],
  'wl-alan-life': [{ id: 'wl-alan-life-1001-4', section: '1. Life story' }], 'wl-grace-life': [{ id: 'wl-grace-life-1002-5', section: '1. Life story' }],
  'bbc-co-uk': [{ id: 'bbc-co-uk-0-9', section: '3. News trends' }]
}
const sites = Object.keys(rows).map((id) => ({ id, kind: 'source' }))
const data = buildLeadersData(leaders, (id) => rows[id] ?? [], sites)

describe('World Leaders tree', () => {
  it('has a workspace for each field, and for each person one card for each section of their websites; other websites are left alone', () => {
    expect(data.tree.workspaces.map((w) => [w.name, w.cards.map((c) => c.name)])).toEqual([['Trending Leaders', ['Ada Lovelace · Life story', 'Ada Lovelace · News and trending now', 'Alan Turing · Life story']], ['AI Leaders', ['Grace Hopper · Life story']]])
    const news = data.cards.get('sys-1000-news-and-trending-now'); expect(news).toMatchObject({ domain: 1000, domainName: 'Ada Lovelace', section: 'News and trending now', sites: 2 }); expect(news!.siteIds).toEqual(['wl-ada-news-1000-2', 'wl-ada-views-1000-3'])
    expect(data.tree.cards).toBe(4); expect(data.tree.user.id).toBe('world-leaders')
  })
  it('seeds a workspace for each field and a profile named as the person, with ids of its own that never touch Domains-Lord', async () => {
    const got: { companies: Array<{ id: string; name: string }>; profiles: Array<{ id: string; name: string; companyId: string; observer?: boolean }>; cards: Array<{ id: string; profileId?: string; companyId?: string; cardType?: string; name: string }> } = { companies: [], profiles: [], cards: [] }
    await seedSystem(data, { companyStore: { ensureSystem: async (i) => { got.companies = i } }, profileStore: { ensureSystem: async (i) => { got.profiles = i } }, monitorStore: { ensureSystemProjects: async (i) => { got.cards = i as never } } }, undefined, LEADERS_IDS)
    expect(got.companies.map((c) => [c.id, c.name])).toEqual([['sys-co-wl-01', 'Trending Leaders'], ['sys-co-wl-02', 'AI Leaders']])
    expect(got.profiles.filter((p) => !p.observer).map((p) => [p.id, p.name, p.companyId])).toEqual([['sys-pr-wl-1000', 'Ada Lovelace', 'sys-co-wl-01'], ['sys-pr-wl-1001', 'Alan Turing', 'sys-co-wl-01'], ['sys-pr-wl-1002', 'Grace Hopper', 'sys-co-wl-02']])
    expect(got.cards).toHaveLength(4); expect(got.cards.every((c) => c.cardType === 'domain_scraper' && c.id.startsWith('sys-1'))).toBe(true); expect(got.cards[0]).toMatchObject({ profileId: 'sys-pr-wl-1000', companyId: 'sys-co-wl-01' })
  })
  it('only the chosen system user is shown in the system world', () => {
    const items = [{ id: 'sys-co-01' }, { id: 'sys-pr-01-001' }, { id: 'sys-001-youtube-and-video' }, { id: 'sys-co-wl-01' }, { id: 'sys-pr-wl-1000' }, { id: 'sys-1000-life-story' }, { id: 'sys-ob-wl-01' }]
    expect(items.map((i) => systemUserOf(i))).toEqual(['domains-lord', 'domains-lord', 'domains-lord', 'world-leaders', 'world-leaders', 'world-leaders', 'world-leaders'])
    setWorld('system'); setSpace('workspace'); setSystemUser('world-leaders'); expect(inWorld(items).map((i) => i.id)).toEqual(['sys-co-wl-01', 'sys-pr-wl-1000', 'sys-1000-life-story', 'sys-ob-wl-01'])
    setSystemUser('domains-lord'); expect(inWorld(items).map((i) => i.id)).toEqual(['sys-co-01', 'sys-pr-01-001', 'sys-001-youtube-and-video']); expect(asSystemUser('nope')).toBe('domains-lord'); setWorld('earth')
  })
  it('only the chosen one of the three system users is shown, and the User Company space of the system world is blank', () => {
    const items = [{ id: 'sys-co-01' }, { id: 'sys-001-news' }, { id: 'sys-co-wl-01' }, { id: 'sys-1000-life-story' }, { id: 'sys-co-wc-01' }, { id: 'sys-pr-wc-2000' }, { id: 'sys-2000-company-overview' }, { id: 'sys-ob-wc-01' }]
    expect(items.map((i) => systemUserOf(i))).toEqual(['domains-lord', 'domains-lord', 'world-leaders', 'world-leaders', 'world-companies', 'world-companies', 'world-companies', 'world-companies'])
    setWorld('system'); setSpace('workspace'); setSystemUser('world-companies'); expect(inWorld(items).map((i) => i.id)).toEqual(['sys-co-wc-01', 'sys-pr-wc-2000', 'sys-2000-company-overview', 'sys-ob-wc-01'])
    for (const u of ['domains-lord', 'world-leaders', 'world-companies'] as const) { setSystemUser(u); setSpace('companies'); expect(inWorld(items)).toEqual([]); setSpace('workspace') } // User Company: nothing of the system is shown there
    expect(asSystemUser('world-companies')).toBe('world-companies'); setSystemUser('domains-lord'); setWorld('earth')
  })
})

describe('World Companies tree', () => {
  const companies: LeadersFile = { people: {}, fields: [{ key: 'space', title: 'Space and Aerospace', about: '', people: [{ slug: 'spacex', name: 'SpaceX', role: '', country: '', domain: 2000 }, { slug: 'blue-origin', name: 'Blue Origin', role: '', country: '', domain: 2001 }] }] }
  const crows: Record<string, Array<{ id: string; section: string }>> = { 'wc-spacex-overview': [{ id: 'wc-spacex-overview-2000-1', section: '1. Company overview' }], 'wc-spacex-funding': [{ id: 'wc-spacex-funding-2000-2', section: '2. Funding and growth' }], 'wc-blue-origin-overview': [{ id: 'wc-blue-origin-overview-2001-1', section: '1. Company overview' }], 'wl-ada-life': [{ id: 'wl-ada-life-1000-1', section: '1. Life story' }] }
  const cdata = buildCompaniesData(companies, (id) => crows[id] ?? [], Object.keys(crows).map((id) => ({ id, kind: 'source' })))
  it('has a workspace for each industry, a profile for each company and its cards, and never touches the websites of leaders', async () => {
    expect(cdata.tree.workspaces.map((w) => [w.id, w.name, w.cards.map((c) => c.name)])).toEqual([['ws-wc-01', 'Space and Aerospace', ['SpaceX · Company overview', 'SpaceX · Funding and growth', 'Blue Origin · Company overview']]]); expect(cdata.tree.user.id).toBe('world-companies'); expect(cdata.cards.has('sys-2000-funding-and-growth')).toBe(true)
    const got: { companies: Array<{ id: string }>; profiles: Array<{ id: string; name: string; observer?: boolean }> } = { companies: [], profiles: [] }
    await seedSystem(cdata, { companyStore: { ensureSystem: async (i) => { got.companies = i } }, profileStore: { ensureSystem: async (i) => { got.profiles = i } }, monitorStore: { ensureSystemProjects: async () => undefined } }, undefined, COMPANIES_IDS)
    expect(got.companies.map((c) => c.id)).toEqual(['sys-co-wc-01']); expect(got.profiles.filter((p) => !p.observer).map((p) => [p.id, p.name])).toEqual([['sys-pr-wc-2000', 'SpaceX'], ['sys-pr-wc-2001', 'Blue Origin']])
  })
})

describe('seeding all the system users', () => {
  it('gives each store one call with everything of every user, so none removes the others\'', async () => {
    const calls = { companies: [] as string[][], profiles: [] as string[][], cards: [] as string[][] }
    const one = (id: string): SystemData => ({ tree: { user: { id: 'domains-lord' } as never, workspaces: [{ id: 'w', name: `W ${id}`, group: 1, cards: [{ id: `sys-${id}-x`, name: `P${id} · X`, domain: Number(id), domainName: `P${id}`, section: 'X', sites: 1 }] }], cards: 1 }, cards: new Map() })
    const r = await seedSystemUsers([{ data: one('1'), ids: DOMAINS_LORD_IDS }, { data: one('1000'), ids: LEADERS_IDS }, { data: one('2000'), ids: COMPANIES_IDS }], { companyStore: { ensureSystem: async (i) => { calls.companies.push(i.map((x) => x.id)) } }, profileStore: { ensureSystem: async (i) => { calls.profiles.push(i.map((x) => x.id)) } }, monitorStore: { ensureSystemProjects: async (i) => { calls.cards.push(i.map((x) => x.id)) } } })
    expect(calls.companies).toEqual([['sys-co-01', 'sys-co-wl-01', 'sys-co-wc-01']]); expect(calls.profiles).toHaveLength(1); expect(calls.profiles[0]).toEqual(expect.arrayContaining(['sys-pr-01-001', 'sys-pr-wl-1000', 'sys-pr-wc-2000', 'sys-ob-01', 'sys-ob-wl-01', 'sys-ob-wc-01'])); expect(calls.cards).toEqual([['sys-1-x', 'sys-1000-x', 'sys-2000-x']]); expect(r).toEqual({ companies: 3, cards: 3 })
  })
})
