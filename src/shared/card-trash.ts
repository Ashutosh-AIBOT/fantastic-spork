import type { DashboardProject } from './dashboard-contract'

export const MIN_CARD_TRASH_RETENTION_DAYS = 7
export const MAX_CARD_TRASH_RETENTION_DAYS = 15
export const CARD_TRASH_RETENTION_DAYS = MIN_CARD_TRASH_RETENTION_DAYS
const DAY_MS = 24 * 60 * 60 * 1000
export const CARD_TRASH_RETENTION_MS = CARD_TRASH_RETENTION_DAYS * DAY_MS

/** Clamps a user/project trash retention window to the supported 7–15 day range. */
export function normalizeTrashRetentionDays(days?: number): number {
  if (typeof days !== 'number' || !Number.isFinite(days)) return CARD_TRASH_RETENTION_DAYS
  return Math.min(MAX_CARD_TRASH_RETENTION_DAYS, Math.max(MIN_CARD_TRASH_RETENTION_DAYS, Math.round(days)))
}

/** True when a card is in Trash (soft-deleted or removed). */
export function isCardTrashed(
  project: Pick<DashboardProject, 'workflowStatus' | 'deletedAt'>
): boolean {
  return Boolean(project.deletedAt) || project.workflowStatus === 'removed'
}

/** Moves a card into 7–15 day Trash while preserving all sources, history, channels, and settings. */
export function markCardTrashed(
  project: DashboardProject,
  deletedBy = 'user',
  now = Date.now(),
  retentionDays = CARD_TRASH_RETENTION_DAYS
): DashboardProject {
  const days = normalizeTrashRetentionDays(retentionDays)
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
    purgeAt: new Date(now + days * DAY_MS).toISOString(),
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
  project: Pick<DashboardProject, 'deletedAt' | 'purgeAt'>,
  retentionDays = CARD_TRASH_RETENTION_DAYS
): number | null {
  if (project.purgeAt) {
    const parsed = Date.parse(project.purgeAt)
    if (Number.isFinite(parsed)) return parsed
  }
  if (project.deletedAt) {
    const parsed = Date.parse(project.deletedAt)
    if (Number.isFinite(parsed)) return parsed + normalizeTrashRetentionDays(retentionDays) * DAY_MS
  }
  return null
}

/** True only when a trashed card has reached its permanent auto-delete deadline. */
export function isTrashExpired(
  project: Pick<DashboardProject, 'workflowStatus' | 'deletedAt' | 'purgeAt'>,
  now = Date.now(),
  retentionDays = CARD_TRASH_RETENTION_DAYS
): boolean {
  if (!isCardTrashed(project)) return false
  const purgeAt = trashPurgeAtMs(project, retentionDays)
  return purgeAt !== null && now >= purgeAt
}

/** Whole days left (0..15) before automatic permanent deletion. */
export function daysLeftInTrash(
  project: Pick<DashboardProject, 'deletedAt' | 'purgeAt'>,
  now = Date.now(),
  retentionDays = CARD_TRASH_RETENTION_DAYS
): number {
  const purgeAt = trashPurgeAtMs(project, retentionDays)
  if (purgeAt === null) return normalizeTrashRetentionDays(retentionDays)
  return Math.max(0, Math.ceil((purgeAt - now) / DAY_MS))
}
