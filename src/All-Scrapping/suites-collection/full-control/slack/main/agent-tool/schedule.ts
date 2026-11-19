// Recurring scrape timers, one per project: set, replace, stop.
import { log } from '../../../../../../main/logging'
import type { AgentSlackSchedulePayload } from './types'

export class ScrapeSchedule {
  private scheduledTimers: Map<string, NodeJS.Timeout> = new Map()

  /** Sets up or updates recurring automated scraping / monitoring for a project. */
  set(payload: AgentSlackSchedulePayload, run: (projectId: string) => Promise<unknown>): { ok: boolean } {
    const existing = this.scheduledTimers.get(payload.projectId)
    if (existing) {
      clearInterval(existing)
      this.scheduledTimers.delete(payload.projectId)
    }

    if (!payload.enabled || payload.intervalMinutes <= 0) {
      return { ok: true }
    }

    const intervalMs = Math.max(1, payload.intervalMinutes) * 60 * 1000
    const timer = setInterval(() => {
      void run(payload.projectId).catch((err) => {
        log.warn('Scheduled agent scrape failed', { projectId: payload.projectId, err })
      })
    }, intervalMs)

    this.scheduledTimers.set(payload.projectId, timer)
    log.info('AgentSlackTool scheduled scrape set', {
      projectId: payload.projectId,
      intervalMinutes: payload.intervalMinutes
    })
    return { ok: true }
  }

  clear(): void {
    for (const timer of this.scheduledTimers.values()) {
      clearInterval(timer)
    }
    this.scheduledTimers.clear()
  }
}
