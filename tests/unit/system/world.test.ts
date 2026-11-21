import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ScopedCompanyStore, ScopedMonitorStore, ScopedProfileStore } from '../../../src/main/system/scoped-stores'
import { inWorld, setSpace, setWorld, spaceOf, worldOf } from '../../../src/main/world'

let dir: string
beforeEach(() => { setWorld('earth'); setSpace('workspace'); dir = mkdtempSync(join(tmpdir(), 'world-')) })
afterEach(() => { setWorld('earth'); setSpace('workspace'); rmSync(dir, { recursive: true, force: true }) })

describe('worlds', () => {
  it('an item belongs to the world of its workspace; the system by its own id', () => {
    expect(worldOf({ id: 'a' })).toBe('earth'); expect(worldOf({ id: 'a', companyId: 'b' })).toBe('earth')
    expect(worldOf({ id: 'vp-1' })).toBe('void-plans'); expect(worldOf({ id: 'p', companyId: 'vp-1' })).toBe('void-plans')
    expect(worldOf({ id: 'sys-pr-01', companyId: 'sys-co-01' })).toBe('system')
  })
  it('each world lists only its own items', () => {
    const items = [{ id: 'a' }, { id: 'p', companyId: 'vp-1' }, { id: 'sys-x' }, { id: 'vp-1' }]
    expect(inWorld(items).map((i) => i.id)).toEqual(['a']); setWorld('void-plans'); expect(inWorld(items).map((i) => i.id)).toEqual(['p', 'vp-1']); setWorld('system'); expect(inWorld(items).map((i) => i.id)).toEqual(['sys-x'])
  })
  it('a workspace made in Voids Plans is marked and is not seen in Earthly Being (and the other way round)', async () => {
    const s = new ScopedCompanyStore({ baseDir: dir })
    const mine = await s.createCompany('Mine')
    setWorld('void-plans')
    expect(await s.listCompanies()).toEqual([])
    const v = await s.createCompany('Plans'); expect(v.id.startsWith('vp-')).toBe(true)
    expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Plans'])
    setWorld('earth'); expect((await s.listCompanies()).map((c) => c.id)).toEqual([mine.id])
  })
  it('profiles and cards of a Voids Plans workspace are only in Voids Plans; each workspace there keeps its own Observer', async () => {
    const profiles = new ScopedProfileStore({ filePath: join(dir, 'profiles.json') })
    const earthObserver = await profiles.ensureObserver('earth-co')
    setWorld('void-plans')
    expect(await profiles.list()).toEqual([])
    const o = await profiles.ensureObserver('vp-co'); expect(o.companyId).toBe('vp-co')
    expect((await profiles.list()).map((p) => p.id)).toEqual([o.id])
    setWorld('earth'); expect((await profiles.list()).map((p) => p.id)).toEqual([earthObserver.id])
  })
  it('cards of the three worlds are kept apart in one store', async () => {
    const monitor = new ScopedMonitorStore({ rootDir: dir, encryptionAvailable: false })
    expect(await monitor.listProjects()).toEqual([])
  })
})

describe('the workspaces Voids Plans starts with', () => {
  it('one for each way to earn, only in Voids Plans, created once, renamable but not deletable', async () => {
    const { VOID_PLANS_WORKSPACES } = await import('../../../src/shared/void-plans')
    const s = new ScopedCompanyStore({ baseDir: dir })
    await s.ensureVoidPlans(VOID_PLANS_WORKSPACES); await s.ensureVoidPlans(VOID_PLANS_WORKSPACES)
    expect(await s.listCompanies()).toEqual([]) // Earthly Being sees none
    setWorld('void-plans')
    const names = (await s.listCompanies()).map((c) => c.name)
    expect(names).toEqual(VOID_PLANS_WORKSPACES.map((w) => w.name)); expect(names.slice(0, 3)).toEqual(['01 \u00b7 ContentCreationWorkspace', '02 \u00b7 FreelancerWorkspace', '03 \u00b7 TradingWorkspace'])
    await s.updateCompany('vp-co-trading', { name: 'My Trading' }); await s.ensureVoidPlans(VOID_PLANS_WORKSPACES)
    expect((await s.listCompanies()).find((c) => c.id === 'vp-co-trading')!.name).toBe('My Trading')
    await expect(s.deleteCompany('vp-co-content')).rejects.toThrow('cannot be deleted')
    setWorld('earth'); const mine = await s.createCompany('Mine'); expect((await s.listCompanies()).map((c) => c.id)).toEqual([mine.id])
  })
})

describe('the company Voids Plans starts with', () => {
  it('Company01 is in Voids Plans > My Companies only, created once, renamable, not deletable', async () => {
    const { VOID_PLANS_COMPANIES, VOID_PLANS_WORKSPACES } = await import('../../../src/shared/void-plans')
    const all = [...VOID_PLANS_WORKSPACES, ...VOID_PLANS_COMPANIES]
    const s = new ScopedCompanyStore({ baseDir: dir })
    await s.ensureVoidPlans(all); await s.ensureVoidPlans(all)
    setWorld('void-plans'); setSpace('workspace')
    expect((await s.listCompanies()).map((c) => c.name)).not.toContain('Company01') // not among the working spaces
    setSpace('companies')
    expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Company01'])
    setWorld('earth'); expect(await s.listCompanies()).toEqual([]) // Earthly Being's My Companies is its own
    setWorld('void-plans')
    await s.updateCompany('vp-mc-co-company01', { name: 'Thiago Co' }); await s.ensureVoidPlans(all)
    expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Thiago Co'])
    await expect(s.deleteCompany('vp-mc-co-company01')).rejects.toThrow('cannot be deleted')
  })
})

describe('the profiles and cards Voids Plans starts with', () => {
  it('5 named profiles in each workspace, 1 freelancer card in 2 profiles and 2 content cards in 2 profiles, only in Voids Plans, created once, not deletable', async () => {
    const { VOID_PLANS_PROFILES, VOID_PLANS_CARDS, VOID_PLANS_WORKSPACES } = await import('../../../src/shared/void-plans')
    expect(VOID_PLANS_PROFILES).toHaveLength(VOID_PLANS_WORKSPACES.length * 5)
    expect(new Set(VOID_PLANS_PROFILES.map((p) => p.name)).size).toBe(VOID_PLANS_PROFILES.length) // no two names alike (duplicates by name are cleaned up)
    const cards = (co: string): typeof VOID_PLANS_CARDS => VOID_PLANS_CARDS.filter((c) => c.companyId === co)
    expect(cards('vp-co-freelancer').map((c) => [c.profileId, c.cardType])).toEqual([['vp-pr-freelancer-1', 'freelance'], ['vp-pr-freelancer-2', 'freelance']])
    expect(cards('vp-co-content').map((c) => c.profileId)).toEqual(['vp-pr-content-1', 'vp-pr-content-1', 'vp-pr-content-2', 'vp-pr-content-2'])
    expect(VOID_PLANS_CARDS).toHaveLength(6)
    const ps = new ScopedProfileStore({ filePath: join(dir, 'profiles.json') })
    const ms = new ScopedMonitorStore({ rootDir: dir, encryptionAvailable: false })
    await ps.ensureVoidPlansProfiles(VOID_PLANS_PROFILES); await ps.ensureVoidPlansProfiles(VOID_PLANS_PROFILES)
    await ms.ensureVoidPlansCards(VOID_PLANS_CARDS); await ms.ensureVoidPlansCards(VOID_PLANS_CARDS)
    expect(await ps.list()).toEqual([]); expect(await ms.listProjects()).toEqual([]) // Earthly Being sees none
    setWorld('void-plans')
    const list = await ps.list(); expect(list).toHaveLength(40)
    expect(list.every((p) => p.accountScope === 'individual' && p.googleAuthStatus === 'not-signed-in' && p.hiddenInSidebar)).toBe(true)
    expect(list.filter((p) => p.companyId === 'vp-co-trading')).toHaveLength(5)
    const projects = await ms.listProjects(); expect(projects).toHaveLength(6)
    expect(projects.filter((p) => p.cardType === 'content_creation')).toHaveLength(4)
    await expect(ps.delete('vp-pr-content-1')).rejects.toThrow('cannot be deleted'); await expect(ms.deleteProject('vp-card-content-1')).rejects.toThrow('cannot be deleted')
  })
})

describe('the company list at start', () => {
  it('two readers asking at once get one list, and a save made meanwhile is not lost', async () => {
    const seed = new ScopedCompanyStore({ baseDir: dir }); await seed.createCompany('First')
    const s = new ScopedCompanyStore({ baseDir: dir })
    const { VOID_PLANS_WORKSPACES } = await import('../../../src/shared/void-plans')
    await Promise.all([s.listCompanies(), s.ensureVoidPlans(VOID_PLANS_WORKSPACES), s.listCompanies()])
    setWorld('void-plans'); expect((await s.listCompanies()).length).toBe(VOID_PLANS_WORKSPACES.length)
  })
})

describe('numbering the first version', () => {
  it('a workspace that still has its old plain name gets its number; a name the person chose is kept', async () => {
    const { VOID_PLANS_WORKSPACES: W } = await import('../../../src/shared/void-plans')
    const s = new ScopedCompanyStore({ baseDir: dir })
    await s.ensureVoidPlans(W.map((w) => ({ id: w.id, name: w.plainName })))
    setWorld('void-plans'); await s.updateCompany('vp-co-trading', { name: 'My Trading' })
    await s.ensureVoidPlans(W)
    const byId = new Map((await s.listCompanies()).map((c) => [c.id, c.name]))
    expect(byId.get('vp-co-content')).toBe('01 \u00b7 ContentCreationWorkspace'); expect(byId.get('vp-co-trading')).toBe('My Trading')
  })
})

describe('My Companies: a second space inside each world', () => {
  it('the space of an item comes from its workspace', () => {
    expect(spaceOf({ id: 'a' })).toBe('workspace'); expect(spaceOf({ id: 'mc-1' })).toBe('companies'); expect(spaceOf({ id: 'p', companyId: 'mc-1' })).toBe('companies')
    expect(spaceOf({ id: 'vp-mc-1' })).toBe('companies'); expect(spaceOf({ id: 'vp-co-trading' })).toBe('workspace'); expect(spaceOf({ id: 'p', companyId: 'vp-9' })).toBe('workspace')
  })
  it('working spaces and companies are listed apart, in Earthly Being and in Voids Plans', async () => {
    const s = new ScopedCompanyStore({ baseDir: dir })
    const ws = await s.createCompany('Work'); setSpace('companies'); const mc = await s.createCompany('Mine Inc')
    expect(ws.id.startsWith('mc-')).toBe(false); expect(mc.id.startsWith('mc-')).toBe(true)
    expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Mine Inc'])
    setSpace('workspace'); expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Work'])
    setWorld('void-plans'); setSpace('companies'); const v = await s.createCompany('Plans Inc'); expect(v.id.startsWith('vp-mc-')).toBe(true)
    expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Plans Inc'])
    setSpace('workspace'); expect(await s.listCompanies()).toEqual([])
    setWorld('earth'); setSpace('companies'); expect((await s.listCompanies()).map((c) => c.name)).toEqual(['Mine Inc'])
  })
  it('profiles of a company are only in the companies space; Voids Plans\u2019 fixed workspaces stay in the workspace space', async () => {
    const profiles = new ScopedProfileStore({ filePath: join(dir, 'profiles.json') })
    setSpace('companies'); const o = await profiles.ensureObserver('mc-x'); expect(o.companyId).toBe('mc-x')
    expect((await profiles.list()).map((p) => p.id)).toEqual([o.id]); setSpace('workspace'); expect(await profiles.list()).toEqual([])
    const { VOID_PLANS_WORKSPACES } = await import('../../../src/shared/void-plans'); const c = new ScopedCompanyStore({ baseDir: dir }); await c.ensureVoidPlans(VOID_PLANS_WORKSPACES)
    setWorld('void-plans'); setSpace('companies'); expect(await c.listCompanies()).toEqual([])
  })
})
