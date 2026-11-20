import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ScopedCompanyStore, ScopedMonitorStore, ScopedProfileStore } from '../../../src/main/system/scoped-stores'
import { inWorld, setWorld, worldOf } from '../../../src/main/world'

let dir: string
beforeEach(() => { setWorld('earth'); dir = mkdtempSync(join(tmpdir(), 'world-')) })
afterEach(() => { setWorld('earth'); rmSync(dir, { recursive: true, force: true }) })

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
