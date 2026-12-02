import type { DashboardProject } from './dashboard-contract'

export const CARD_TRASH_RETENTION_DAYS = 7
export const CARD_TRASH_RETENTION_MS = CARD_TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** True when a card is in Trash (soft-deleted or removed). */
export function isCardTrashed(
  project: Pick<DashboardProject, 'workflowStatus' | 'deletedAt'>
): boolean {
  return Boolean(project.deletedAt) || project.workflowStatus === 'removed'
}

/** Moves a card into 7-day Trash while preserving all sources, history, channels, and settings. */
export function markCardTrashed(
  project: DashboardProject,
  deletedBy = 'user',
  now = Date.now()
): DashboardProject {
  const prev =
    project.workflowStatus === 'removed'
      ? (project.previousWorkflowStatus ?? 'active')
      : (project.workflowStatus ?? 'active')
  return {
    ...project,
    previousWorkflowStatus: prev,
    workflowStatus: 'removed',
    hiddenInSidebar: true,
    deletedAt: new Date(now).toISOString(),
    purgeAt: new Date(now + CARD_TRASH_RETENTION_MS).toISOString(),
    deletedBy
  }
}

/** Restores a trashed card to its prior workflow state with all history and settings intact. */
export function restoreTrashedCard(project: DashboardProject): DashboardProject {
  const restoredStatus =
    project.previousWorkflowStatus && project.previousWorkflowStatus !== 'removed'
      ? project.previousWorkflowStatus
      : 'active'
  return {
    ...project,
    workflowStatus: restoredStatus,
    hiddenInSidebar: false,
    deletedAt: undefined,
    purgeAt: undefined,
    deletedBy: undefined,
    previousWorkflowStatus: undefined
  }
}

/** Epoch ms when a trashed card should be automatically purged, or null when unscheduled. */
export function trashPurgeAtMs(
  project: Pick<DashboardProject, 'deletedAt' | 'purgeAt'>
): number | null {
  if (project.purgeAt) {
    const parsed = Date.parse(project.purgeAt)
    if (Number.isFinite(parsed)) return parsed
  }
  if (project.deletedAt) {
    const parsed = Date.parse(project.deletedAt)
    if (Number.isFinite(parsed)) return parsed + CARD_TRASH_RETENTION_MS
  }
  return null
}

/** True only when a trashed card has reached its 7-day permanent auto-delete deadline. */
export function isTrashExpired(
  project: Pick<DashboardProject, 'workflowStatus' | 'deletedAt' | 'purgeAt'>,
  now = Date.now()
): boolean {
  if (!isCardTrashed(project)) return false
  const purgeAt = trashPurgeAtMs(project)
  return purgeAt !== null && now >= purgeAt
}

/** Whole days left (0..7) before automatic permanent deletion. */
export function daysLeftInTrash(
  project: Pick<DashboardProject, 'deletedAt' | 'purgeAt'>,
  now = Date.now()
): number {
  const purgeAt = trashPurgeAtMs(project)
  if (purgeAt === null) return CARD_TRASH_RETENTION_DAYS
  return Math.max(0, Math.ceil((purgeAt - now) / DAY_MS))
}
