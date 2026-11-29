import { isDay, localDay, rollupDay, type WorkEvent } from '../../shared/report-centre'
import type { WorkJournal } from './journal'

const STATUSES = ['open', 'done', 'missed'] as const
/** The owner (or the same rule for an agent) sets a task of a day to open, done or missed: one more journal line, source `owner`; the page shows the last status. */
export function markTask(j: WorkJournal, q: { day?: string; taskId: string; status: string; note?: string }, source = 'owner'): { ok: true; event: WorkEvent } | { ok: false; error: string } {
  const status = STATUSES.find((s) => s === q.status); if (!status) return { ok: false, error: 'A task can be open, done or missed.' }
  const day = isDay(q.day) ? q.day : localDay(Date.now())
  const task = rollupDay(day, j.readDay(day)).tasks.find((t) => t.taskId === String(q.taskId)); if (!task) return { ok: false, error: `There is no task "${String(q.taskId).slice(0, 60)}" on ${day}.` }
  return j.record({ kind: 'task', title: task.title, taskId: task.taskId, status, detail: q.note || task.detail, goalKey: task.goalKey, cardId: 'app' }, source)
}
