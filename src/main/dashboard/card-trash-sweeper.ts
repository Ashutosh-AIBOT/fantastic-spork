import { isTrashExpired } from '../../shared/card-trash'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { log } from '../logging'
import { archiveCardSkillsBeforeDelete } from '../skills-evolution/archive-on-delete'

export interface CardTrashSweeperDeps {
  monitorStore: {
    listProjects: () => Promise<DashboardProject[]>
    deleteProject: (projectId: string) => Promise<void>
  }
  aiSettings?: { clearProject: (projectId: string) => Promise<void> }
  clearPartition?: (projectId: string) => Promise<void>
  retentionDays?: number
  onPurged?: (purgedIds: string[]) => Promise<void> | void
}

const DEFAULT_SWEEP_INTERVAL_MS = 60 * 60 * 1000

/** Permanently deletes one project card and cleans its AI settings + Electron partition. */
export async function purgeCardCompletely(
  deps: Pick<CardTrashSweeperDeps, 'monitorStore' | 'aiSettings' | 'clearPartition'>,
  projectId: string
): Promise<void> {
  await deps.monitorStore.deleteProject(projectId)
  if (deps.aiSettings) await deps.aiSettings.clearProject(projectId).catch(() => undefined)
  if (deps.clearPartition) await deps.clearPartition(projectId).catch(() => undefined)
}

/** Scans trashed cards and permanently purges any whose 7–15 day recovery window has expired. */
export async function sweepExpiredTrashedCards(
  deps: CardTrashSweeperDeps,
  now = Date.now()
): Promise<string[]> {
  const projects = await deps.monitorStore.listProjects()
  const expired = projects.filter((p) => !p.system && isTrashExpired(p, now, deps.retentionDays))
  if (expired.length === 0) return []

  const purgedIds: string[] = []
  for (const project of expired) {
    try {
      try { archiveCardSkillsBeforeDelete(project) } catch { /* best-effort skill preservation */ }
      await purgeCardCompletely(deps, project.id)
      purgedIds.push(project.id)
    } catch (err) {
      log.warn('[card-trash] Failed to auto-purge expired card', {
        projectId: project.id,
        error: String(err)
      })
    }
  }
  if (purgedIds.length > 0) {
    log.info('[card-trash] Auto-purged expired trashed cards', { count: purgedIds.length, purgedIds })
    await deps.onPurged?.(purgedIds)
  }
  return purgedIds
}

/** Runs an immediate startup sweep and checks hourly for expired 7-day trashed cards. */
export function startCardTrashSweeper(
  deps: CardTrashSweeperDeps,
  intervalMs = DEFAULT_SWEEP_INTERVAL_MS
): () => void {
  const runSweep = (): void => {
    void sweepExpiredTrashedCards(deps).catch((err) =>
      log.warn('[card-trash] Trash sweep failed', { error: String(err) })
    )
  }
  runSweep()
  const timer = setInterval(runSweep, intervalMs)
  timer.unref?.()
  return () => clearInterval(timer)
}
