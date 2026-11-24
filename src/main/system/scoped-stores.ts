import type { Company } from '../../shared/company-contract'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { emptyProfileApps, type Profile } from '../../shared/types'
import { CompanyStore } from '../company/company-store'
import { MonitorStore } from '../dashboard/monitor-store'
import { ProfileStore } from '../profiles/profile-store'
import { newObserver } from '../profiles/observer-rules'
import { registerCardSession } from '../profiles/card-session-registry'
import { buildCardProject } from '../../shared/create-card'
import { isFixedVoidPlansCard, isFixedVoidPlansProfile, isFixedVoidPlansWorkspace, isLegacyVoidPlansItem, type VoidPlansCard, type VoidPlansProfile } from '../../shared/void-plans'
import { COMPANIES_MARK, VOID_PLANS_PREFIX, inWorld, personNow, spaceNow, worldNow } from '../world'
import { isSystemId, systemActive } from './visibility'

/** Nobody changes what the system made (and no workspace is made while the System user is chosen: it would be hidden at once). */
const refuse = (id?: string): void => { if (isSystemId(id)) throw new Error('The system users are made by the system and cannot be changed here.') }

/** The three stores, with the system's items kept out of the person's lists (and the person's out of the system's): each list shows one side, chosen by `setSystemActive`. */
/** Another part of the app that read a list a moment before the system's items were stored could save it back without them; every save therefore puts the system's own items back in. */
const withSystem = <T extends { id: string }>(list: readonly T[], own: readonly T[] | null): T[] => (own ? [...list.filter((i) => !isSystemId(i.id)), ...own] : [...list])

export class ScopedCompanyStore extends CompanyStore {
  private own: Company[] | null = null
  protected override async save(companies: Company[]): Promise<void> { return super.save(withSystem(companies, this.own)) }
  /** WorldEScrapers lists Trending (what is talked about now) first, then the groups of domains in their order. */
  /** Every workspace of every world (the planet's agent sees the whole system, not only the world that is chosen). */
  async listAllCompanies(): Promise<Company[]> { return super.listCompanies() }
  override async listCompanies(): Promise<Company[]> {
    const list = inWorld(await super.listCompanies())
    return worldNow() === 'system' ? [...list.filter((c) => c.name === 'Trending'), ...list.filter((c) => c.name !== 'Trending')] : list
  }
  protected override newCompanyId(): string { const voids = worldNow() === 'void-plans'; return `${voids ? VOID_PLANS_PREFIX : ''}${spaceNow() === 'companies' ? COMPANIES_MARK : ''}${voids && personNow() ? `${personNow()}-` : ''}${super.newCompanyId()}` }
  override async createCompany(name: string): Promise<Company> { if (systemActive()) throw new Error('Workspaces are not made while the System user is chosen.'); return super.createCompany(name) }
  override async updateCompany(id: string, updates: Parameters<CompanyStore['updateCompany']>[1]): Promise<Company> { refuse(id); return super.updateCompany(id, updates) }
  override async deleteCompany(id: string): Promise<boolean> { refuse(id); if (isFixedVoidPlansWorkspace(id)) throw new Error('This workspace is part of Voids Plans and cannot be deleted.'); return super.deleteCompany(id) }
  /** The workspaces Voids Plans starts with: created if missing (a person's rename is kept); nothing else is touched. */
  async ensureVoidPlans(items: ReadonlyArray<{ id: string; name: string; plainName?: string }>): Promise<void> {
    const stored = await this.load(); const now = new Date().toISOString(); let changed = false
    const list = stored.filter((c) => !isLegacyVoidPlansItem(c.id)); if (list.length !== stored.length) changed = true // the older shared starting workspaces: each person has their own now
    const next = list.map((c) => { const i = items.find((x) => x.id === c.id); if (i && i.plainName && c.name === i.plainName) { changed = true; return { ...c, name: i.name, updatedAt: now } } return c }) // the first version had no number: it gets one; a name the person chose is kept
    const missing = items.filter((i) => !next.some((c) => c.id === i.id))
    if (missing.length > 0) { changed = true; next.push(...missing.map((i) => ({ id: i.id, name: i.name, createdAt: now, updatedAt: now }))) }
    if (changed) await this.save(next)
  }
  /** The system's workspaces: created or renamed to match, saved once; nothing else is touched. */
  async ensureSystem(items: ReadonlyArray<{ id: string; name: string }>): Promise<void> {
    const list = await this.load(); const now = new Date().toISOString(); const next = [...list]; let changed = false
    for (const i of items) {
      const at = next.findIndex((c) => c.id === i.id)
      if (at < 0) { next.push({ id: i.id, name: i.name, createdAt: now, updatedAt: now }); changed = true } else if (next[at].name !== i.name) { next[at] = { ...next[at], name: i.name, updatedAt: now }; changed = true }
    }
    this.own = next.filter((c) => isSystemId(c.id))
    if (changed) await this.save(next)
  }
}

export class ScopedProfileStore extends ProfileStore {
  private observerChain: Promise<unknown> = Promise.resolve()
  /** One Observer for each workspace, one at a time. Observers an older version made without a workspace (a new one at every start) are one and the same: the first is given to the workspace and the extra ones are removed. */
  override ensureObserver(companyId: string): Promise<Profile> {
    const run = this.observerChain.then(async () => {
      if (companyId.startsWith(VOID_PLANS_PREFIX) || companyId.startsWith(COMPANIES_MARK)) return super.ensureObserver(companyId) // Voids Plans and My Companies keep their own Observers; the older ones without a workspace belong to Earthly Being's working spaces
      const data = await this.read()
      const mine = data.profiles.find((p) => p.companyId === companyId && p.accountScope === 'observer')
      const orphans = data.profiles.filter((p) => p.accountScope === 'observer' && !p.companyId && !isSystemId(p.id))
      if (!mine && orphans.length > 0) {
        const adopted: Profile = { ...orphans[0], companyId }; const drop = new Set(orphans.map((p) => p.id))
        await this.write({ profiles: [...data.profiles.filter((p) => !drop.has(p.id)), adopted] }); return adopted
      }
      if (mine && orphans.length > 0) { const drop = new Set(orphans.map((p) => p.id)); await this.write({ profiles: data.profiles.filter((p) => !drop.has(p.id)) }); return mine }
      return super.ensureObserver(companyId)
    })
    this.observerChain = run.catch(() => undefined)
    return run
  }
  private own: Profile[] | null = null
  protected override async write(data: { profiles: Profile[] }): Promise<void> { return super.write({ ...data, profiles: withSystem(data.profiles, this.own) }) }
  override async list(): Promise<Profile[]> { return inWorld(await super.list()) }
  /** Every profile of every world. */
  async listAll(): Promise<Profile[]> { return super.list() }
  /** The stored profile loses its workspace when it is read back, so the system's profiles take theirs from their id (`sys-pr-GG-DDD` and `sys-ob-GG` belong to `sys-co-GG`). */
  protected override async read(): Promise<{ profiles: Profile[] }> {
    const data = await super.read()
    for (const p of data.profiles) { const g = /^sys-(?:pr|ob)-(\d\d)/.exec(p.id)?.[1]; if (g) p.companyId = `sys-co-${g}` }
    return data
  }
  override async delete(profileId: string): Promise<void> { refuse(profileId); if (isFixedVoidPlansProfile(profileId)) throw new Error('This profile is part of Voids Plans and cannot be deleted.'); return super.delete(profileId) }
  /** The profiles Voids Plans starts with (named only, no email or Google login yet): created if missing; nothing that exists is changed. */
  async ensureVoidPlansProfiles(items: ReadonlyArray<VoidPlansProfile>): Promise<void> {
    const data = await this.read(); const now = new Date().toISOString()
    const kept = data.profiles.filter((p) => !isLegacyVoidPlansItem(p.id) && !(p.companyId && isLegacyVoidPlansItem(p.companyId))); const dropped = kept.length !== data.profiles.length; data.profiles = kept
    const have = new Set(data.profiles.map((p) => p.id)); const missing = items.filter((i) => !have.has(i.id)); if (missing.length === 0) { if (dropped) await this.write(data); return }
    data.profiles.push(...missing.map((i): Profile => ({ id: i.id, companyId: i.companyId, displayName: i.name, createdAt: now, avatarColor: '#8b5cf6', googleAuthStatus: 'not-signed-in', accountScope: 'individual', hiddenInSidebar: true, apps: emptyProfileApps(), customLinks: [] })))
    await this.write(data)
  }
  /** The system's profiles (no Google, no apps): created or renamed to match, saved once; nothing else is touched. */
  async ensureSystem(items: ReadonlyArray<{ id: string; name: string; companyId: string; observer?: boolean }>): Promise<void> {
    const data = await this.read(); let changed = false
    for (const i of items) {
      const at = data.profiles.findIndex((p) => p.id === i.id)
      if (at >= 0) { if (data.profiles[at].displayName !== i.name || data.profiles[at].companyId !== i.companyId) { data.profiles[at] = { ...data.profiles[at], displayName: i.name, companyId: i.companyId }; changed = true }; continue }
      if (i.observer) { data.profiles.push({ ...newObserver(i.companyId, 0), id: i.id }); changed = true; continue }
      data.profiles.push({ id: i.id, companyId: i.companyId, displayName: i.name, createdAt: new Date().toISOString(), avatarColor: '#6366f1', googleAuthStatus: 'not-signed-in', accountScope: 'individual', muted: true, hiddenInSidebar: true, apps: emptyProfileApps(), customLinks: [] })
      changed = true
    }
    const keep = new Set(items.map((i) => i.id)); const before = data.profiles.length
    data.profiles = data.profiles.filter((p) => !isSystemId(p.id) || keep.has(p.id)); if (data.profiles.length !== before) changed = true
    this.own = data.profiles.filter((p) => isSystemId(p.id))
    if (changed) await this.write(data)
  }
}

export class ScopedMonitorStore extends MonitorStore {
  private own: DashboardProject[] | null = null
  protected override async write(data: Parameters<MonitorStore['write']>[0]): Promise<void> { return super.write({ ...data, projects: withSystem(data.projects, this.own) }) }
  override async listProjects(): Promise<DashboardProject[]> { return inWorld(await super.listProjects()) }
  /** Every card of every world. */
  async listAllProjects(): Promise<DashboardProject[]> { return super.listProjects() }
  override async upsertProject(input: Parameters<MonitorStore['upsertProject']>[0]): Promise<DashboardProject> { refuse((input.project as { id?: string }).id); return super.upsertProject(input) }
  override async deleteProject(projectId: string): Promise<void> { refuse(projectId); if (isFixedVoidPlansCard(projectId)) throw new Error('This card is part of Voids Plans and cannot be deleted.'); return super.deleteProject(projectId) }
  /** The cards Voids Plans starts with: created if missing (a card the person changed is kept as it is). */
  async ensureVoidPlansCards(items: ReadonlyArray<VoidPlansCard>): Promise<void> {
    return this.enqueueMutation(async () => {
      const data = await this.read(); const at = new Date().toISOString()
      const kept = data.projects.filter((p) => !isLegacyVoidPlansItem(p.id)); const dropped = kept.length !== data.projects.length; data.projects = kept
      const have = new Set(data.projects.map((p) => p.id)); const missing = items.filter((i) => !have.has(i.id))
      if (missing.length === 0) { for (const p of data.projects) if (isFixedVoidPlansCard(p.id)) registerCardSession(p); if (dropped) await this.write(data); return }
      for (const i of missing) {
        const base = buildCardProject({ name: i.name, profile: { id: i.profileId, apps: {} } as unknown as Profile, now: () => Date.parse(at), random: () => 0 })
        const card: DashboardProject = { ...base, id: i.id, companyId: i.companyId, profileId: i.profileId, cardType: i.cardType, sessionScheme: 'v2', teamId: `pending-${i.id}`, createdAt: at }
        data.projects.push(card); registerCardSession(card)
      }
      await this.write(data)
    })
  }
  /** The system's cards, in one write: created or updated to match; nothing else is touched. */
  async ensureSystemProjects(items: readonly DashboardProject[]): Promise<void> {
    return this.enqueueMutation(async () => {
      const data = await this.read(); const byId = new Map(data.projects.map((p) => [p.id, p])); let changed = false
      for (const i of items) {
        const old = byId.get(i.id)
        const same = old && (Object.keys(i) as Array<keyof DashboardProject>).every((k) => k === 'createdAt' || JSON.stringify(old[k]) === JSON.stringify(i[k]))
        if (!same) { byId.set(i.id, old ? { ...old, ...i, createdAt: old.createdAt } : i); changed = true }
        registerCardSession(i)
      }
      const keep = new Set(items.map((i) => i.id)) // a card the system no longer gives (a renamed section, an old model) is removed, as the profile store does
      for (const id of [...byId.keys()]) if (isSystemId(id) && !keep.has(id)) { byId.delete(id); changed = true }
      this.own = [...byId.values()].filter((p) => isSystemId(p.id))
      if (changed) { data.projects = [...byId.values()]; this.sqliteStore.upsertCardsBatch(data.projects); await this.write(data) }
    })
  }
}
