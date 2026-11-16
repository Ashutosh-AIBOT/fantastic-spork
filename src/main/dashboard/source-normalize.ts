import type { DashboardProjectDefaults, ProjectSource } from '../../shared/dashboard-contract'
import { effectiveIntervalMinutes } from '../../shared/schedule-interval'

/** Fill the source fields that a new card inherits from global settings (moved unchanged from monitor-store). */
export function normalizeSource(source: ProjectSource, defaults: DashboardProjectDefaults): ProjectSource {
  return {
    ...source,
    channels: Array.isArray(source.channels) ? source.channels : [],
    selectionMode: source.selectionMode ?? 'include',
    scheduleEnabled: source.scheduleEnabled ?? defaults.scheduleEnabled,
    scheduleIntervalMinutes: source.scheduleIntervalMinutes ?? defaults.intervalMinutes,
    backfillHours: source.backfillHours ?? defaults.backfillHours,
    allowDms: source.allowDms ?? defaults.allowDms,
    catchUpCapDays: source.catchUpCapDays ?? defaults.catchUpCapDays
  }
}

/**
 * A stored interval that actually CHANGED is a deliberate choice (the settings screens and the agent
 * only change it when the owner asks), so it is marked explicit and honoured exactly. Saving a form
 * without touching the interval does not mark it, and a mark already present is never lost.
 */
export function markExplicitInterval(prev: ProjectSource | undefined, next: ProjectSource): ProjectSource {
  if (next.scheduleIntervalExplicit === true) return next
  if (prev?.scheduleIntervalExplicit === true) return { ...next, scheduleIntervalExplicit: true }
  const before = prev?.scheduleIntervalMinutes
  if (prev && before !== undefined && next.scheduleIntervalMinutes !== undefined && next.scheduleIntervalMinutes !== before) {
    return { ...next, scheduleIntervalExplicit: true }
  }
  return next
}

/**
 * Older data stores 15 minutes for "nothing chosen", while the engine really polls every 20 s (direct API)
 * or 30 s (Teams/WhatsApp). Present the interval that really runs, so settings screens tell the truth and
 * a later pick of 15 minutes registers as a change. Explicit choices are never touched. Mutates in place.
 */
export function healLegacyInterval(source: ProjectSource): void {
  if (source.scheduleIntervalExplicit === true || source.scheduleIntervalMinutes !== 15) return
  const real = effectiveIntervalMinutes(source)
  if (real !== 15) source.scheduleIntervalMinutes = real as ProjectSource['scheduleIntervalMinutes']
}
