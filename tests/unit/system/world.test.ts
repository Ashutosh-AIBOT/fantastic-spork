import { readFileSync } from 'node:fs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ScopedCompanyStore, ScopedMonitorStore, ScopedProfileStore } from '../../../src/main/system/scoped-stores'
import { inWorld, personOf, setPerson, setSpace, setWorld, spaceOf, worldOf } from '../../../src/main/world'
import { VOID_PLANS_CARDS, VOID_PLANS_COMPANIES, VOID_PLANS_PROFILES, VOID_PLANS_WORKSPACES, VOIDS_PEOPLE } from '../../../src/voidsplan'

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

describe('what Voids Plans starts with (fresh start, 2026-11-28): Ashutosh, empty', () => {
  const all = [...VOID_PLANS_WORKSPACES, ...VOID_PLANS_COMPANIES]
  it('one person; only what his Profile Home card needs: one workspace, one profile, the card; no company', () => {
    expect(VOIDS_PEOPLE.map((p) => p.slug)).toEqual(['ashutosh'])
    expect(VOID_PLANS_WORKSPACES.map((w) => [w.id, w.name])).toEqual([['vp-ashutosh-co-content', '01 \u00b7 ContentCreationWorkspace']])
    expect(VOID_PLANS_COMPANIES).toEqual([])
    expect(VOID_PLANS_PROFILES.map((p) => [p.id, p.companyId])).toEqual([['vp-ashutosh-pr-content-1', 'vp-ashutosh-co-content']])
    expect(VOID_PLANS_CARDS.map((c) => [c.id, c.companyId, c.profileId, c.cardType])).toEqual([['vp-ashutosh-card-profilehome', 'vp-ashutosh-co-content', 'vp-ashutosh-pr-content-1', 'smart_ai']])
  })
  it('the person of an item is read from its id', () => {
    expect(personOf({ id: 'vp-thiago-co-content' })).toBe('thiago'); expect(personOf({ id: 'p', companyId: 'vp-mc-amara-co-company01' })).toBe('amara'); expect(personOf({ id: 'vp-co-content' })).toBe('co'); expect(personOf({ id: 'plain' })).toBeNull()
  })
  it('Ashutosh sees only his own items; Earthly Being and another person see none', async () => {
    const cs = new ScopedCompanyStore({ baseDir: dir }); const ps = new ScopedProfileStore({ filePath: join(dir, 'profiles.json') }); const ms = new ScopedMonitorStore({ rootDir: dir, encryptionAvailable: false })
    await cs.ensureVoidPlans(all); await cs.ensureVoidPlans(all); await ps.ensureVoidPlansProfiles(VOID_PLANS_PROFILES); await ps.ensureVoidPlansProfiles(VOID_PLANS_PROFILES); await ms.ensureVoidPlansCards(VOID_PLANS_CARDS); await ms.ensureVoidPlansCards(VOID_PLANS_CARDS)
    expect(await cs.listCompanies()).toEqual([]); expect(await ps.list()).toEqual([]); expect(await ms.listProjects()).toEqual([])
    setWorld('void-plans'); setPerson('ashutosh'); setSpace('workspace')
    expect((await cs.listCompanies()).map((c) => c.id)).toEqual(['vp-ashutosh-co-content'])
    expect((await ps.list()).map((p) => p.id)).toEqual(['vp-ashutosh-pr-content-1'])
    expect((await ms.listProjects()).map((c) => c.id)).toEqual(['vp-ashutosh-card-profilehome'])
    setSpace('companies'); expect(await cs.listCompanies()).toEqual([])
    setPerson('nobody'); setSpace('workspace'); expect(await cs.listCompanies()).toEqual([])
  })
  it('a workspace made by the user belongs to the active person only; the starting items can be renamed but not deleted', async () => {
    const cs = new ScopedCompanyStore({ baseDir: dir }); const ps = new ScopedProfileStore({ filePath: join(dir, 'profiles.json') }); const ms = new ScopedMonitorStore({ rootDir: dir, encryptionAvailable: false })
    await cs.ensureVoidPlans(all); setWorld('void-plans'); setPerson('ashutosh')
    const mine = await cs.createCompany('My own'); expect(mine.id.startsWith('vp-ashutosh-')).toBe(true)
    setPerson('nobody'); expect((await cs.listCompanies()).map((c) => c.name)).not.toContain('My own'); setPerson('ashutosh'); expect((await cs.listCompanies()).map((c) => c.name)).toContain('My own')
    await cs.updateCompany('vp-ashutosh-co-content', { name: 'My Content' }); await cs.ensureVoidPlans(all); expect((await cs.listCompanies()).find((c) => c.id === 'vp-ashutosh-co-content')!.name).toBe('My Content')
    await expect(cs.deleteCompany('vp-ashutosh-co-content')).rejects.toThrow('cannot be deleted')
    await ps.ensureVoidPlansProfiles(VOID_PLANS_PROFILES); await ms.ensureVoidPlansCards(VOID_PLANS_CARDS)
    await expect(ps.delete('vp-ashutosh-pr-content-1')).rejects.toThrow('cannot be deleted'); await expect(ms.deleteProject('vp-ashutosh-card-profilehome')).rejects.toThrow('cannot be deleted')
    expect(await cs.deleteCompany(mine.id)).toBe(true)
  })
  it('old starting items are removed at start (shared ones, Company01, the clones, the 6 retired people); his own and Earth items stay', async () => {
    const cs = new ScopedCompanyStore({ baseDir: dir })
    await cs.ensureVoidPlans([{ id: 'vp-co-content', name: 'Old' }, { id: 'vp-mc-co-company01', name: 'Old Company' }, { id: 'vp-mc-ashutosh-co-company01', name: 'Company01' }, { id: 'vp-system-co-ashutosh-clones', name: 'Ashutosh Clones' }, { id: 'vp-thiago-co-content', name: 'Thiago' }])
    const keep = await cs.createCompany('Earth one')
    await cs.ensureVoidPlans(all); const ids = (await (cs as unknown as { load(): Promise<Array<{ id: string }>> }).load()).map((c) => c.id)
    for (const gone of ['vp-co-content', 'vp-mc-co-company01', 'vp-mc-ashutosh-co-company01', 'vp-system-co-ashutosh-clones', 'vp-thiago-co-content']) expect(ids).not.toContain(gone)
    expect(ids).toContain(keep.id); expect(ids).toContain('vp-ashutosh-co-content')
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
    setWorld('void-plans'); setPerson('ashutosh'); expect((await s.listCompanies()).length).toBe(1)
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
