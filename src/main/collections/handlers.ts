import type {
  CollectionsResult, PowerRow, PowerSetRequest, PowersView, TabKeyRow, TabKeySetRequest, TraceEvent, TraceReadRequest
} from '../../shared/contracts/collections'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { CATALOG_POWERS, isGated, powerHealth } from '../../shared/powers'
import { suiteRegistry } from '../../shared/suites'
import { TraceBuffer } from '../../shared/trace'
import { setCardPower } from '../dashboard/card-powers'
import type { MonitorStore } from '../dashboard/monitor-store'
import type { TabKeyStore } from '../dashboard/tab-key-store'

export interface CollectionsDeps {
  monitorStore: Pick<MonitorStore, 'listProjects' | 'upsertProject'>
  tabKeys: Pick<TabKeyStore, 'list' | 'set'>
  trace: Pick<TraceBuffer, 'read'>
  /** Called after a card's powers change so its child agents follow. */
  onPowersChanged: (project: DashboardProject) => void
}

const ok = <T>(value: T): CollectionsResult<T> => ({ ok: true, value })
const fail = (err: unknown): CollectionsResult<never> => ({ ok: false, error: err instanceof Error ? err.message : String(err) })
const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

function viewOf(project: DashboardProject): PowersView {
  const powers: PowerRow[] = suiteRegistry.list().map((s) => {
    const entry = project.powers?.[s.id]
    const base = { id: s.id, name: s.name, icon: s.icon, group: s.group ?? ('full-control' as const) }
    if (!entry?.enabled) return { ...base, state: 'not-added' as const, ...(entry ? { addedAt: entry.addedAt } : {}) }
    const health = powerHealth(project.sources, s.id)
    return { ...base, state: health.status, ...(health.reason ? { reason: health.reason } : {}), addedAt: entry.addedAt }
  })
  // Domains and fields of world leaders: on or off only (they have no account to connect).
  const catalog: PowerRow[] = CATALOG_POWERS.map((c) => {
    const entry = project.powers?.[c.id]
    const base = { id: c.id, name: c.name, icon: c.icon, group: c.group, count: c.count, ...(c.section ? { section: c.section } : {}) }
    return entry?.enabled ? { ...base, state: 'added' as const, addedAt: entry.addedAt } : { ...base, state: 'not-added' as const, ...(entry ? { addedAt: entry.addedAt } : {}) }
  })
  return { projectId: project.id, gated: isGated(project.powers), powers: [...powers, ...catalog] }
}

export function createCollectionsHandlers(deps: CollectionsDeps) {
  const find = async (projectId: unknown): Promise<DashboardProject> => {
    const project = (await deps.monitorStore.listProjects()).find((p) => p.id === text(projectId))
    if (!project) throw new Error('This project no longer exists.')
    return project
  }
  return {
    async powersList(projectId: string): Promise<CollectionsResult<PowersView>> {
      try { return ok(viewOf(await find(projectId))) } catch (e) { return fail(e) }
    },
    async powersSet(req: PowerSetRequest): Promise<CollectionsResult<PowersView>> {
      try {
        const project = await find(req?.projectId)
        const updated = await setCardPower(deps.monitorStore, project.id, text(req.suiteId), req.enabled === true)
        deps.onPowersChanged(updated)
        return ok(viewOf(updated))
      } catch (e) { return fail(e) }
    },
    /** The company comes from the card, never from the caller, so a card cannot read another company's events. */
    async traceRead(req: TraceReadRequest): Promise<CollectionsResult<TraceEvent[]>> {
      try {
        const filter = { outcome: req?.outcome, suiteId: req?.suiteId }
        if (req?.scope === 'card') {
          const project = await find(req.projectId)
          return ok(deps.trace.read(project.companyId, `card:${project.id}`, filter))
        }
        if (req?.scope === 'global' && text(req.companyId)) return ok(deps.trace.read(text(req.companyId), 'global', filter))
        return { ok: false, error: 'Choose a card, or a working space for the global view.' }
      } catch (e) { return fail(e) }
    },
    async tabKeysList(projectId: string): Promise<CollectionsResult<TabKeyRow[]>> {
      try { return ok(await deps.tabKeys.list((await find(projectId)).id)) } catch (e) { return fail(e) }
    },
    async tabKeySet(req: TabKeySetRequest): Promise<CollectionsResult<TabKeyRow[]>> {
      try {
        const project = await find(req?.projectId)
        await deps.tabKeys.set(project.id, text(req.tabId), typeof req.key === 'string' ? req.key : null)
        return ok(await deps.tabKeys.list(project.id))
      } catch (e) { return fail(e) }
    }
  }
}
