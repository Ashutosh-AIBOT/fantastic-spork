import type { DashboardProject } from '../../shared/dashboard-contract'
import {
  ALLOWED_INTERVALS_MINUTES,
  describeInterval,
  nearestAllowedInterval,
  snapToAllowedInterval
} from '../../shared/schedule-interval'

export type SchedulePlan = { ok: true; interval: number } | { ok: false; message: string }

export interface ScheduleChange {
  sourceId: string
  label: string
  platform: string
}

const allowedText = (): string => ALLOWED_INTERVALS_MINUTES.map(describeInterval).join(', ')

/** Validates what the agent was asked for. A value that is not an offered interval is refused with a hint. */
export function planSchedule(requested: number | undefined): SchedulePlan {
  const interval = snapToAllowedInterval(requested ?? 15)
  if (interval !== null) return { ok: true, interval }
  const near = nearestAllowedInterval(requested ?? NaN)
  const hint = near === null ? '' : ` The closest is every ${describeInterval(near)}: say \`schedule every ${describeInterval(near)}\`.`
  return {
    ok: false,
    message: `⏱️ I can only schedule these intervals: ${allowedText()}.${hint}\n\nNothing was changed.`
  }
}

/**
 * Sets the schedule on EVERY enabled browser source of the card (Slack, Teams, WhatsApp) and marks the
 * interval as chosen on purpose, so the scheduler runs exactly that. Mutates `project` (the caller saves it).
 */
export function applySchedule(project: DashboardProject, interval: number, enabled: boolean): ScheduleChange[] {
  const changes: ScheduleChange[] = []
  for (const source of project.sources ?? []) {
    if (source.kind !== 'browser' || source.enabled === false) continue
    source.scheduleEnabled = enabled
    source.scheduleIntervalMinutes = interval as typeof source.scheduleIntervalMinutes
    source.scheduleIntervalExplicit = true
    changes.push({ sourceId: source.id, label: source.workspaceName || source.workspaceId || source.id, platform: source.platform ?? 'slack' })
  }
  return changes
}

export function scheduleReply(changes: ScheduleChange[], interval: number, enabled: boolean): string {
  const lines = changes.map((c) => `- ${c.platform}: ${c.label}`)
  return [
    '⏱️ **Automated Scrape Schedule Configured**',
    '',
    enabled
      ? `Background scraping is **ON**, every **${describeInterval(interval)}**, for ${changes.length} source${changes.length === 1 ? '' : 's'}:`
      : `Background scraping has been **PAUSED** for ${changes.length} source${changes.length === 1 ? '' : 's'}:`,
    ...lines
  ].join('\n')
}
