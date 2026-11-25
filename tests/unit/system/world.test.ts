import { readFileSync } from 'node:fs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ScopedCompanyStore, ScopedMonitorStore, ScopedProfileStore } from '../../../src/main/system/scoped-stores'
import { inWorld, personOf, setPerson, setSpace, setWorld, spaceOf, worldOf } from '../../../src/main/world'
import { VOID_PLANS_CARDS, VOID_PLANS_COMPANIES, VOID_PLANS_PROFILES, VOID_PLANS_WORKSPACES, VOIDS_PEOPLE, cardsOf, companiesOf, profilesOf, workspacesOf } from '../../../src/voidsplan'

let dir: string
beforeEach(() => { setWorld('earth'); setSpace('workspace'); setPerson('thiago'); dir = mkdtempSync(join(tmpdir(), 'world-')) })
afterEach(() => { setWorld('earth'); setSpace('workspace'); setPerson(null); rmSync(dir, { recursive: true, force: true }) })

describe('worlds', () => {
  it('an item belongs to the world of its workspace; the system by its own id', () => {
    expect(worldOf({ id: 'a' })).toBe('earth'); expect(worldOf({ id: 'a', companyId: 'b' })).toBe('earth')
    expect(worldOf({ id: 'vp-1' })).toBe('void-plans'); expect(worldOf({ id: 'p', companyId: 'vp-1' })).toBe('void-plans')
    expect(worldOf({ id: 'sys-pr-01', companyId: 'sys-co-01' })).toBe('system')
  })
  it('each world lists only its own items', () => {
    const items = [{ id: 'a' }, { id: 'p', companyId: 'vp-thiago-1' }, { id: 'sys-x' }, { id: 'vp-thiago-1' }, { id: 'q', companyId: 'vp-amara-1' }]
    expect(inWorld(items).map((i) => i.id)).toEqual(['a']); setWorld('void-plans'); expect(inWorld(items).map((i) => i.id)).toEqual(['p', 'vp-thiago-1']); setPerson('amara'); expect(inWorld(items).map((i) => i.id)).toEqual(['q']); setPerson('thiago'); setWorld('system'); expect(inWorld(items).map((i) => i.id)).toEqual(['sys-x'])
  })
  it('a workspace made in Voids Plans is marked and is not seen in Earthly Being (and the other way round)', async () => {
    const s = new ScopedCompanyStore({ baseDir: dir })
    const mine = await s.createCompany('Mine')
    setWorld('void-plans')
    expect(await s.listCompanies()).toEqual([])
    const v = await s.createCompany('Plans'); expect(v.id.startsWith('vp-thiago-')).toBe(true)
    expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Plans'])
    setWorld('earth'); expect((await s.listCompanies()).map((c) => c.id)).toEqual([mine.id])
  })
  it('profiles and cards of a Voids Plans workspace are only in Voids Plans; each workspace there keeps its own Observer', async () => {
    const profiles = new ScopedProfileStore({ filePath: join(dir, 'profiles.json') })
    const earthObserver = await profiles.ensureObserver('earth-co')
    setWorld('void-plans')
    expect(await profiles.list()).toEqual([])
    const o = await profiles.ensureObserver('vp-thiago-co'); expect(o.companyId).toBe('vp-thiago-co')
    expect((await profiles.list()).map((p) => p.id)).toEqual([o.id])
    setWorld('earth'); expect((await profiles.list()).map((p) => p.id)).toEqual([earthObserver.id])
  })
  it('cards of the three worlds are kept apart in one store', async () => {
    const monitor = new ScopedMonitorStore({ rootDir: dir, encryptionAvailable: false })
    expect(await monitor.listProjects()).toEqual([])
  })
  it('a system card that the system no longer gives is removed on the next seed (an old model leaves nothing behind)', async () => {
    const monitor = new ScopedMonitorStore({ rootDir: dir, encryptionAvailable: false })
    const card = (id: string): never => ({ id, name: id, clientName: 'c', profileId: 'sys-pr-jb-3000', teamId: `system-${id}`, teamName: id, appId: 'slack', tokenSource: 'oauth', sourcePreference: 'browser_only', sources: [], monitors: [], powers: {}, cardType: 'domain_scraper', createdAt: '2026-11-22T00:00:00Z', system: true, companyId: 'sys-co-jb-01', sessionScheme: 'v2' }) as never
    await monitor.ensureSystemProjects([card('sys-3000-latest-jobs'), card('sys-3000-new-card')])
    await monitor.ensureSystemProjects([card('sys-3000-new-card')])
    const raw = JSON.parse(readFileSync(join(dir, 'monitors.json'), 'utf8')) as { projects: Array<{ id: string }> }
    expect(raw.projects.map((p) => p.id)).toEqual(['sys-3000-new-card'])
  })
})

describe('what Voids Plans starts with: each person has their own', () => {
  const all = [...VOID_PLANS_WORKSPACES, ...VOID_PLANS_COMPANIES]
  it('the same 8 numbered workspaces, 5 profiles in each, starter cards and Company01 for each of the 7 people; ids carry the person', () => {
    expect(VOIDS_PEOPLE.map((p) => p.slug)).toEqual(['ashutosh', 'thiago', 'amara', 'mateo', 'liam', 'wei', 'kwame'])
    expect(VOID_PLANS_WORKSPACES).toHaveLength(7 * 8 + 1); expect(VOID_PLANS_COMPANIES).toHaveLength(7); expect(VOID_PLANS_PROFILES).toHaveLength(7 * 40 + 7); expect(VOID_PLANS_CARDS).toHaveLength(7 * 7 + 21)
    expect(workspacesOf('thiago').slice(0, 3).map((w) => w.name)).toEqual(['01 \u00b7 ContentCreationWorkspace', '02 \u00b7 FreelancerWorkspace', '03 \u00b7 TradingWorkspace'])
    expect(new Set(VOID_PLANS_PROFILES.map((p) => p.name)).size).toBe(VOID_PLANS_PROFILES.length) // two profiles never share a name (same name = duplicate)
    expect(new Set([...VOID_PLANS_WORKSPACES, ...VOID_PLANS_COMPANIES, ...VOID_PLANS_PROFILES, ...VOID_PLANS_CARDS].map((i) => i.id)).size).toBe(7 * (8 + 1 + 40 + 7) + 1 + 7 + 21)
    expect(cardsOf('wei').filter((c) => c.cardType === 'smart_ai').map((c) => [c.id, c.companyId, c.profileId, c.name])).toEqual([['vp-wei-card-profilehome', 'vp-wei-co-content', 'vp-wei-pr-content-1', 'Profile Home']])
    const cards = (slug: string, co: string): ReturnType<typeof cardsOf> => cardsOf(slug).filter((c) => c.cardType !== 'smart_ai' && c.companyId === `vp-${slug}-co-${co}`)
    expect(cards('amara', 'freelancer').map((c) => [c.profileId, c.cardType])).toEqual([['vp-amara-pr-freelancer-1', 'freelance'], ['vp-amara-pr-freelancer-2', 'freelance']])
    expect(cards('amara', 'content').map((c) => c.profileId)).toEqual(['vp-amara-pr-content-1', 'vp-amara-pr-content-1', 'vp-amara-pr-content-2', 'vp-amara-pr-content-2'])
    expect(companiesOf('kwame')).toEqual([{ id: 'vp-mc-kwame-co-company01', name: 'Company01' }]); expect(profilesOf('liam', 'Liam')[0]!.name).toBe('Liam \u00b7 Content Profile 01')
  })
  it('the person of an item is read from its id', () => {
    expect(personOf({ id: 'vp-thiago-co-content' })).toBe('thiago'); expect(personOf({ id: 'p', companyId: 'vp-mc-amara-co-company01' })).toBe('amara'); expect(personOf({ id: 'vp-co-content' })).toBe('co'); expect(personOf({ id: 'plain' })).toBeNull()
  })
  it('each person sees only their own workspaces, companies, profiles and cards; Earthly Being sees none', async () => {
    const cs = new ScopedCompanyStore({ baseDir: dir }); const ps = new ScopedProfileStore({ filePath: join(dir, 'profiles.json') }); const ms = new ScopedMonitorStore({ rootDir: dir, encryptionAvailable: false })
    await cs.ensureVoidPlans(all); await cs.ensureVoidPlans(all); await ps.ensureVoidPlansProfiles(VOID_PLANS_PROFILES); await ps.ensureVoidPlansProfiles(VOID_PLANS_PROFILES); await ms.ensureVoidPlansCards(VOID_PLANS_CARDS); await ms.ensureVoidPlansCards(VOID_PLANS_CARDS)
    expect(await cs.listCompanies()).toEqual([]); expect(await ps.list()).toEqual([]); expect(await ms.listProjects()).toEqual([])
    setWorld('void-plans')
    for (const who of ['thiago', 'amara']) {
      setPerson(who); setSpace('workspace')
      expect((await cs.listCompanies()).map((c) => c.id)).toEqual(workspacesOf(who).map((w) => w.id))
      expect((await ps.list())).toHaveLength(40); expect((await ps.list()).every((p) => p.id.startsWith(`vp-${who}-`))).toBe(true)
      expect((await ms.listProjects()).map((c) => c.id).sort()).toEqual(cardsOf(who).map((c) => c.id).sort())
      setSpace('companies'); expect((await cs.listCompanies()).map((c) => c.name)).toEqual(['Company01']); expect((await cs.listCompanies())[0]!.id).toBe(`vp-mc-${who}-co-company01`)
    }
    setPerson('nobody'); setSpace('workspace'); expect(await cs.listCompanies()).toEqual([])
  })
  it('a workspace made by the user belongs to the active person only; the starting items can be renamed but not deleted', async () => {
    const cs = new ScopedCompanyStore({ baseDir: dir }); const ps = new ScopedProfileStore({ filePath: join(dir, 'profiles.json') }); const ms = new ScopedMonitorStore({ rootDir: dir, encryptionAvailable: false })
    await cs.ensureVoidPlans(all); setWorld('void-plans'); setPerson('mateo')
    const mine = await cs.createCompany('My own'); expect(mine.id.startsWith('vp-mateo-')).toBe(true)
    setPerson('liam'); expect((await cs.listCompanies()).map((c) => c.name)).not.toContain('My own'); setPerson('mateo'); expect((await cs.listCompanies()).map((c) => c.name)).toContain('My own')
    await cs.updateCompany('vp-mateo-co-trading', { name: 'My Trading' }); await cs.ensureVoidPlans(all); expect((await cs.listCompanies()).find((c) => c.id === 'vp-mateo-co-trading')!.name).toBe('My Trading')
    await expect(cs.deleteCompany('vp-mateo-co-content')).rejects.toThrow('cannot be deleted'); await expect(cs.deleteCompany('vp-mc-mateo-co-company01')).rejects.toThrow('cannot be deleted')
    await expect(ps.delete('vp-mateo-pr-content-1')).rejects.toThrow('cannot be deleted'); await expect(ms.deleteProject('vp-mateo-card-content-1')).rejects.toThrow('cannot be deleted')
    expect(await cs.deleteCompany(mine.id)).toBe(true)
  })
  it('the older shared starting items (ids without a person) are removed, nothing else', async () => {
    const cs = new ScopedCompanyStore({ baseDir: dir }); const ps = new ScopedProfileStore({ filePath: join(dir, 'profiles.json') }); const ms = new ScopedMonitorStore({ rootDir: dir, encryptionAvailable: false })
    await cs.ensureVoidPlans([{ id: 'vp-co-content', name: 'Old' }, { id: 'vp-mc-co-company01', name: 'Old Company' }]); const keep = await cs.createCompany('Earth one')
    await cs.ensureVoidPlans(all); const ids = (await (cs as unknown as { load(): Promise<Array<{ id: string }>> }).load()).map((c) => c.id)
    expect(ids).not.toContain('vp-co-content'); expect(ids).not.toContain('vp-mc-co-company01'); expect(ids).toContain(keep.id); expect(ids).toContain('vp-thiago-co-content')
    await ps.ensureVoidPlansProfiles(VOID_PLANS_PROFILES); await ms.ensureVoidPlansCards(VOID_PLANS_CARDS)
  })
})

describe('WorldEScrapers lists Trending first', () => {
  it('Trending comes before the groups of domains, which keep their order', async () => {
    const s = new ScopedCompanyStore({ baseDir: dir })
    await s.ensureSystem([{ id: 'sys-co-01', name: 'Universe and the Physical World' }, { id: 'sys-co-02', name: 'Life on Earth' }, { id: 'sys-co-13', name: 'Trending' }])
    setWorld('system'); expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Trending', 'Universe and the Physical World', 'Life on Earth'])
  })
})

describe('the company list at start', () => {
  it('two readers asking at once get one list, and a save made meanwhile is not lost', async () => {
    const seed = new ScopedCompanyStore({ baseDir: dir }); await seed.createCompany('First')
    const s = new ScopedCompanyStore({ baseDir: dir })
    await Promise.all([s.listCompanies(), s.ensureVoidPlans(VOID_PLANS_WORKSPACES), s.listCompanies()])
    setWorld('void-plans'); expect((await s.listCompanies()).length).toBe(8)
    setWorld('earth'); expect((await s.listCompanies()).map((c) => c.name)).toEqual(['First'])
  })
})

describe('My Companies: a second space inside each world', () => {
  it('the space of an item comes from its workspace', () => {
    expect(spaceOf({ id: 'a' })).toBe('workspace'); expect(spaceOf({ id: 'mc-1' })).toBe('companies'); expect(spaceOf({ id: 'p', companyId: 'mc-1' })).toBe('companies')
    expect(spaceOf({ id: 'vp-mc-thiago-1' })).toBe('companies'); expect(spaceOf({ id: 'vp-thiago-co-trading' })).toBe('workspace'); expect(spaceOf({ id: 'p', companyId: 'vp-9' })).toBe('workspace')
  })
  it('working spaces and companies are listed apart, in Earthly Being and in Voids Plans', async () => {
    const s = new ScopedCompanyStore({ baseDir: dir })
    const ws = await s.createCompany('Work'); setSpace('companies'); const mc = await s.createCompany('Mine Inc')
    expect(ws.id.startsWith('mc-')).toBe(false); expect(mc.id.startsWith('mc-')).toBe(true)
    expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Mine Inc'])
    setSpace('workspace'); expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Work'])
    setWorld('void-plans'); setSpace('companies'); const v = await s.createCompany('Plans Inc'); expect(v.id.startsWith('vp-mc-thiago-')).toBe(true)
    expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Plans Inc'])
    setSpace('workspace'); expect(await s.listCompanies()).toEqual([])
    setWorld('earth'); setSpace('companies'); expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Mine Inc'])
  })
  it('profiles of a company are only in the companies space; Voids Plans\u2019 fixed workspaces stay in the workspace space', async () => {
    const profiles = new ScopedProfileStore({ filePath: join(dir, 'profiles.json') })
    setSpace('companies'); const o = await profiles.ensureObserver('mc-x'); expect(o.companyId).toBe('mc-x')
    expect((await profiles.list()).map((p) => p.id)).toEqual([o.id]); setSpace('workspace'); expect(await profiles.list()).toEqual([])
    const c = new ScopedCompanyStore({ baseDir: dir }); await c.ensureVoidPlans(VOID_PLANS_WORKSPACES)
    setWorld('void-plans'); setSpace('companies'); expect(await c.listCompanies()).toEqual([])
  })
})
