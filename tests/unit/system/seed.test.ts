// @vitest-environment node
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ScopedCompanyStore, ScopedMonitorStore, ScopedProfileStore } from '../../../src/main/system/scoped-stores'
import { seedSystem } from '../../../src/main/system/seed'
import { buildSystemData } from '../../../src/main/system/system-tree'
import { setSystemActive } from '../../../src/main/system/visibility'

let dir: string
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'sys-')); setSystemActive(false) })
afterEach(() => { setSystemActive(false); rmSync(dir, { recursive: true, force: true }) })
const stores = () => ({ companyStore: new ScopedCompanyStore({ baseDir: dir }), profileStore: new ScopedProfileStore({ filePath: join(dir, 'profiles.json') }), monitorStore: new ScopedMonitorStore({ rootDir: dir, encryptionAvailable: false }) })

describe('Domains-Lord stored for real', () => {
  it('creates 13 workspaces, 13 profiles and a Domain Scrapper card for each section; running again changes nothing', async () => {
    const data = buildSystemData(); const s = stores()
    const r = await seedSystem(data, s)
    expect(r.companies).toBe(13); expect(r.cards).toBe(data.tree.cards)
    setSystemActive(true)
    expect(await s.companyStore.listCompanies()).toHaveLength(13); expect(await s.profileStore.list()).toHaveLength(26) // a Domains-Lord profile and an Observer for each workspace
    const cards = await s.monitorStore.listProjects()
    expect(cards).toHaveLength(data.tree.cards); expect(cards.every((c) => c.cardType === 'domain_scraper' && c.system && (c.sources ?? []).length === 0)).toBe(true)
    await seedSystem(data, stores())
    expect(await stores().monitorStore.listProjects()).toHaveLength(data.tree.cards)
  })
  it('shows them only while the System user is chosen, and the person\'s own items only while it is not', async () => {
    const s = stores(); await s.companyStore.createCompany('Mine'); await seedSystem(buildSystemData(), s)
    expect((await s.companyStore.listCompanies()).map((c) => c.name)).toEqual(['Mine'])
    expect(await s.monitorStore.listProjects()).toHaveLength(0)
    setSystemActive(true)
    expect((await s.companyStore.listCompanies()).some((c) => c.name === 'Mine')).toBe(false)
  })
})

describe('what the system made cannot be changed', () => {
  it('refuses to rename or delete a system workspace, profile or card, and to make a workspace while the System user is chosen', async () => {
    const s = stores(); await seedSystem(buildSystemData(), s)
    await expect(s.companyStore.updateCompany('sys-co-01', { name: 'x' })).rejects.toThrow(/cannot be changed/)
    await expect(s.companyStore.deleteCompany('sys-co-01')).rejects.toThrow(/cannot be changed/)
    await expect(s.profileStore.delete('sys-pr-01')).rejects.toThrow(/cannot be changed/)
    await expect(s.monitorStore.deleteProject('sys-003-physics')).rejects.toThrow(/cannot be changed/)
    setSystemActive(true)
    await expect(s.companyStore.createCompany('Mine')).rejects.toThrow(/not made while/)
  })
})
