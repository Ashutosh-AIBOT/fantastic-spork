// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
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
    expect(await s.companyStore.listCompanies()).toHaveLength(13); expect((await s.profileStore.list()).length).toBeGreaterThan(100) // a profile for each domain and an Observer for each workspace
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
    await expect(s.profileStore.delete('sys-pr-01-001')).rejects.toThrow(/cannot be changed/)
    await expect(s.monitorStore.deleteProject('sys-003-physics')).rejects.toThrow(/cannot be changed/)
    setSystemActive(true)
    await expect(s.companyStore.createCompany('Mine')).rejects.toThrow(/not made while/)
  })
})

describe('a profile for each domain', () => {
  it('names profiles after the domains, keeps each in its workspace after a restart, and gives each card to its domain profile', async () => {
    const data = buildSystemData(); await seedSystem(data, stores()); await seedSystem(data, stores())
    setSystemActive(true)
    const s = stores(); const ws = data.tree.workspaces[0]; const domains = new Set(ws.cards.map((c) => c.domain))
    const mine = (await s.profileStore.list()).filter((p) => p.companyId === 'sys-co-01')
    expect(mine).toHaveLength(domains.size + 1) // the domains and an Observer
    expect(mine.some((p) => p.displayName === 'Astronomy and cosmos')).toBe(true)
    const card = (await s.monitorStore.listProjects()).find((c) => c.id === ws.cards[0].id)!
    expect(mine.find((p) => p.id === card.profileId)?.displayName).toBe(ws.cards[0].domainName)
  })
})

describe('one Observer for each workspace', () => {
  it('keeps the workspace of a profile across restarts, and merges the Observers an older version piled up (one per start) into one', async () => {
    const dir2 = mkdtempSync(join(tmpdir(), 'obs-')); const file = join(dir2, 'profiles.json')
    const mk = (id: string) => ({ id, displayName: 'Observer', accountScope: 'observer', createdAt: '2026-01-01T00:00:00Z', avatarColor: '#64748b', googleAuthStatus: 'not-signed-in', apps: {}, customLinks: [] })
    writeFileSync(file, JSON.stringify({ profiles: [mk('o1'), mk('o2'), mk('o3')] }))
    const s = new ScopedProfileStore({ filePath: file })
    await Promise.all([s.ensureObserver('c1'), s.ensureObserver('c2')])
    const after = await new ScopedProfileStore({ filePath: file }).list()
    const obs = after.filter((p) => p.accountScope === 'observer')
    expect(obs.map((p) => p.companyId).sort()).toEqual(['c1', 'c2']) // one for each workspace, workspace kept after reading the file again
    await new ScopedProfileStore({ filePath: file }).ensureObserver('c1'); await new ScopedProfileStore({ filePath: file }).ensureObserver('c2')
    expect((await new ScopedProfileStore({ filePath: file }).list()).filter((p) => p.accountScope === 'observer')).toHaveLength(2) // starting again adds none
    rmSync(dir2, { recursive: true, force: true })
  })
})
