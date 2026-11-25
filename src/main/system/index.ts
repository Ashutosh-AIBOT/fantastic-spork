import { mkdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { IpcChannels } from '../../shared/ipc-contract'
import { type SystemTree, type SystemUserId, BOARD_USERS } from '../../shared/system'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { boardIds, COMPANIES_IDS, DOMAINS_LORD_IDS as DOMAINS_IDS, LEADERS_IDS, seedSystemUsers, type SystemStores } from './seed'
import { VOID_PLANS_CARDS, VOID_PLANS_COMPANIES, VOID_PLANS_PROFILES, VOID_PLANS_WORKSPACES } from '../../shared/void-plans'
import { asSpace, asSystemUser, asWorld, personNow, setSpace, setSystemUser, setWorld } from '../world'
import { ensureProfileHomeCardsForAll } from '../profiles/profile-home-ensure'
import { isSystemId, setSystemActive } from './visibility'
import { atomicWriteFile } from '../storage/atomic-write'
import { createSystemCards, type SystemCards } from './system-cards'
import { buildSystemData } from './system-tree'
import { buildBoardData, buildCompaniesData, buildLeadersData } from './leaders-tree'
import type { SystemData } from './system-tree'

export type { SystemCards } from './system-cards'

/** The system users (Domains-Lord): their workspaces and cards, built once from the sources, and the saved choices of their cards. */
export function createSystem(userData: string): { cards: SystemCards; tree: (user?: SystemUserId) => SystemTree; data: ReturnType<typeof buildSystemData>; leaders: ReturnType<typeof buildLeadersData>; companies: ReturnType<typeof buildCompaniesData>; boards: Map<SystemUserId, SystemData> } {
  const data = buildSystemData(); const leaders = buildLeadersData(); const companies = buildCompaniesData()
  const boards = new Map<SystemUserId, SystemData>(BOARD_USERS.map((b) => [b.id, buildBoardData(b)])) // Jobs, Leads, Trending, Events, Market, Country News
  const all = { tree: data.tree, cards: new Map([...data.cards, ...leaders.cards, ...companies.cards, ...[...boards.values()].flatMap((d) => [...d.cards])]) } // the cards of every user are controlled the same way
  const file = (k: string): string => join(userData, k)
  const cards = createSystemCards(all, {
    read: async (k) => { try { return await readFile(file(k), 'utf8') } catch { return null } },
    write: async (k, t) => { await mkdir(dirname(file(k)), { recursive: true }); await atomicWriteFile(file(k), t) }
  })
  return { cards, tree: (user) => (user === 'world-leaders' ? leaders.tree : user === 'world-companies' ? companies.tree : (user && boards.get(user)?.tree) || data.tree), data, leaders, companies, boards }
}

/** Answers the System screens and stores Domains-Lord for real (its workspaces, profiles and cards) at every start; the lists show it only while the System user is chosen. */
export function wireSystem(system: ReturnType<typeof createSystem> | undefined, deps: { companyStore?: unknown; profileStore?: unknown; monitorStore?: unknown }): void {
  const stores = deps as Partial<SystemStores>
  handleInvoke(IpcChannels.CollectionsSystemTree, async (user?: unknown) => (system ? { ok: true as const, value: system.tree(asSystemUser(user)) } : { ok: false as const, error: 'The system users are not available.' }))
  let stored: Promise<unknown> = Promise.resolve()
  // The screen reads its lists again right after this answer, so the system's items must be stored first.
  handleInvoke(IpcChannels.CollectionsSystemActive, async (on: boolean) => { await stored; return { ok: true as const, value: { changed: setSystemActive(on === true) } } })
  handleInvoke(IpcChannels.CollectionsWorld, async (req: unknown) => {
    await stored
    const r = (typeof req === 'object' && req ? req : { world: req }) as { world?: unknown; space?: unknown; user?: unknown }
    const changed = [setWorld(asWorld(r.world)), setSpace(asSpace(r.space)), setSystemUser(asSystemUser(r.user)), personChanged()].some(Boolean) // a different person is also a change: Voids Plans shows only the active person's items
    // Every workspace of the world that was just chosen has its Observer (at start only the first world's were made).
    if (changed && deps.companyStore instanceof ScopedCompanyStore && deps.profileStore instanceof ScopedProfileStore) {
      const profiles = deps.profileStore
      await deps.companyStore.listCompanies().then((list) => Promise.all(list.filter((c) => !isSystemId(c.id)).map((c) => profiles.ensureObserver(c.id)))).catch((err) => log.warn('observer ensure failed', { error: String(err) }))
    }
    return { ok: true as const, value: { changed } }
  })
  if (deps.companyStore instanceof ScopedCompanyStore) { const voidPlans = deps.companyStore.ensureVoidPlans([...VOID_PLANS_WORKSPACES, ...VOID_PLANS_COMPANIES]).catch((err) => log.warn('could not store the Voids Plans workspaces', { error: String(err) })); stored = Promise.all([stored, voidPlans]) }
  if (deps.profileStore instanceof ScopedProfileStore && deps.monitorStore instanceof ScopedMonitorStore) {
    // Voids Plans' profiles and cards (names only): after its workspaces are stored; created once, never changed after.
    const profiles = deps.profileStore; const monitor = deps.monitorStore
    stored = stored.then(() => profiles.ensureVoidPlansProfiles(VOID_PLANS_PROFILES)).then(() => monitor.ensureVoidPlansCards(VOID_PLANS_CARDS)).then(() => ensureProfileHomeCardsForAll(profiles, monitor)).catch((err) => log.warn('could not store the Voids Plans profiles and cards', { error: String(err) }))
  }
  if (system && stores.companyStore && stores.profileStore && stores.monitorStore) {
    // All the users in one call to each store (a store keeps exactly what it was last given as the system's items).
    stored = stored.then(() => seedSystemUsers([{ data: system.data, ids: DOMAINS_IDS }, { data: system.leaders, ids: LEADERS_IDS }, { data: system.companies, ids: COMPANIES_IDS }, ...BOARD_USERS.map((b) => ({ data: system.boards.get(b.id)!, ids: boardIds(b.prefix) }))], stores as SystemStores)).then((r) => log.info('system users stored', r)).catch((err) => log.warn('could not store the system users', { error: String(err) }))
  }
}
import { ScopedCompanyStore, ScopedMonitorStore, ScopedProfileStore } from './scoped-stores'

let lastPerson: string | null | undefined
/** True when the active Voids Plans person is not the one the last answer was about. */
const personChanged = (): boolean => { const now = personNow(); const changed = lastPerson !== now; lastPerson = now; return changed }
export { ScopedCompanyStore, ScopedMonitorStore, ScopedProfileStore } from './scoped-stores'
export { LightBrowserViewManager } from './light-views'
