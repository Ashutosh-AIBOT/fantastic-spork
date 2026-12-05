import type { CardLevelId } from '../../shared/card-levels'
import { isScheduleDue, LEVEL_SYSTEM_SCHEDULES, nextRunForCadence, type SystemQueueTask } from '../../shared/system-mode'

export interface QueueCardRef {
  cardId: string
  level: CardLevelId
  label: string
}

export interface TaskRunResult {
  status: 'done' | 'deferred' | 'failed'
  reason?: string
  response?: string
}

/** Startup priority: Identity (L8) runs FIRST, then Workspace (L9), Profile Home (L11), WorldEScrapers (L7), then others. */
const LEVEL_PRIORITY: Record<CardLevelId, number> = {
  L8: 0, L9: 1, L11: 2, L7: 3, L10: 4, L12: 5, L6: 6, L5: 7, L4: 8, L3: 9, L2: 10, L1: 99
}

const DEFAULT_CARDS: readonly QueueCardRef[] = [
  { level: 'L8', cardId: 'earthly-identity', label: 'Earthly Identity' },
  { level: 'L9', cardId: 'workspace', label: 'Workspace' },
  { level: 'L10', cardId: 'profile-account', label: 'Profile Account' },
  { level: 'L11', cardId: 'profile-home', label: 'Profile Home' },
  { level: 'L12', cardId: 'project-default', label: 'Active Projects' },
  { level: 'L7', cardId: 'world-observers', label: 'WorldEScrapers' },
  { level: 'L6', cardId: 'earth', label: 'Earth' },
  { level: 'L5', cardId: 'solar-system', label: 'Solar System' },
  { level: 'L3', cardId: 'milky-way', label: 'Milky Way' },
  { level: 'L2', cardId: 'void-01', label: 'Void 01' }
]

function toQueueTasks(todayDate: string, card: QueueCardRef, existingById: Map<string, SystemQueueTask>): SystemQueueTask[] {
  if (card.level === 'L1') return []
  return (LEVEL_SYSTEM_SCHEDULES[card.level] ?? []).map((tpl) => {
    const id = `${todayDate}:${card.cardId}:${tpl.id}`
    const prev = existingById.get(id)
    if (prev) return { ...prev, enabled: prev.enabled ?? true, cadence: prev.cadence ?? tpl.cadence }
    return { id, title: `${tpl.title} (${card.label})`, level: card.level, cadence: tpl.cadence, role: tpl.role, cardId: card.cardId, enabled: true, status: 'pending', retries: 0 }
  })
}

/** Builds daily role-based tasks ordered Identity-first (L1 The Void intentionally has no schedules). */
export function buildDailySystemQueue(todayDate: string, cards: readonly QueueCardRef[], existing: readonly SystemQueueTask[]): SystemQueueTask[] {
  const existingById = new Map(existing.filter((t) => t.id.startsWith(`${todayDate}:`)).map((t) => [t.id, t]))
  const tasks: SystemQueueTask[] = []
  const seenLevels = new Set<CardLevelId>()

  for (const card of cards) {
    if (card.level === 'L1') continue
    seenLevels.add(card.level)
    tasks.push(...toQueueTasks(todayDate, card, existingById))
  }
  for (const fallback of DEFAULT_CARDS) {
    if (!seenLevels.has(fallback.level)) tasks.push(...toQueueTasks(todayDate, fallback, existingById))
  }
  return tasks.sort((a, b) => (LEVEL_PRIORITY[a.level] ?? 99) - (LEVEL_PRIORITY[b.level] ?? 99))
}

/**
 * Non-blocking busy-aware queue runner with 2h-2h30m per-card jitter:
 * - Skips disabled tasks and tasks whose jittered `nextRunAt` is still in the future.
 * - Defers busy tasks (+2m retry) and immediately continues to the next ready task.
 */
export async function processQueueStep(
  queue: readonly SystemQueueTask[],
  runTask: (task: SystemQueueTask) => Promise<TaskRunResult>,
  now = new Date(),
  rng: () => number = Math.random
): Promise<SystemQueueTask[]> {
  const nowIso = now.toISOString()
  const next: SystemQueueTask[] = []
  for (const task of queue) {
    if (!task.enabled || task.status === 'failed') { next.push(task); continue }
    if (task.status === 'done' && !isScheduleDue(task.nextRunAt, now)) { next.push(task); continue }
    if (task.status === 'deferred' && task.nextRetryAt && Date.parse(task.nextRetryAt) > now.getTime()) { next.push(task); continue }
    try {
      const res = await runTask(task)
      if (res.status === 'deferred') {
        next.push({ ...task, status: 'deferred', retries: task.retries + 1, lastRunAt: nowIso, nextRetryAt: new Date(now.getTime() + 2 * 60_000).toISOString(), reason: res.reason ?? 'Busy — will retry' })
      } else {
        next.push({ ...task, status: res.status, lastRunAt: nowIso, nextRunAt: nextRunForCadence(task.cadence, now, rng), nextRetryAt: undefined, reason: res.reason, response: res.response ?? res.reason })
      }
    } catch (e) {
      next.push({ ...task, status: 'deferred', retries: task.retries + 1, lastRunAt: nowIso, reason: e instanceof Error ? e.message : String(e) })
    }
  }
  return next
}
