import { isCatalogPower, setPower, setPowerStatus, type CardPowers, type PowerStatus } from '../../shared/powers'
import { suiteRegistry } from '../../shared/suites'
import type { DashboardProject } from '../../shared/dashboard-contract'
import type { MonitorStore } from './monitor-store'

type Store = Pick<MonitorStore, 'listProjects' | 'upsertProject'>

async function update(store: Store, projectId: string, change: (p: DashboardProject) => DashboardProject['powers']): Promise<DashboardProject> {
  const project = (await store.listProjects()).find((p) => p.id === projectId)
  if (!project) throw new Error('This project no longer exists.')
  const next = { ...project, powers: change(project) }
  await store.upsertProject({ project: next })
  return next
}

/**
 * The powers an older card (no powers record) already effectively has: one for each enabled source
 * whose site has a suite. Used so that switching on Powers mode never switches off a site that worked.
 */
export function legacyPowers(project: DashboardProject, now: Date): CardPowers {
  let powers: CardPowers = {}
  for (const source of project.sources ?? []) {
    if (source.enabled !== false && suiteRegistry.get(source.platform)) powers = setPower(powers, source.platform, true, now)
  }
  return powers
}

/** Switch a suite on or off for one card. Only known suites can be added. */
export async function setCardPower(store: Store, projectId: string, suiteId: string, enabled: boolean, now = new Date()): Promise<DashboardProject> {
  if (!suiteRegistry.get(suiteId) && !isCatalogPower(suiteId)) throw new Error(`Unknown power "${suiteId}".`)
  return update(store, projectId, (p) => setPower(p.powers ?? legacyPowers(p, now), suiteId, enabled, now))
}

/** Record how a power is doing (connected, degraded, error...). */
export async function setCardPowerStatus(store: Store, projectId: string, suiteId: string, status: PowerStatus, reason?: string): Promise<DashboardProject> {
  return update(store, projectId, (p) => setPowerStatus(p.powers, suiteId, status, reason))
}
