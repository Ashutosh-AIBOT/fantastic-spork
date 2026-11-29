import { localDay, rollupDay, type WorkEvent } from '../../shared/report-centre'
import type { WorkJournal } from './journal'

/** How long a system job may be late before its task counts as missed. */
export const WINDOW_MS = 2 * 3_600_000
export interface SystemTimes { learning: string[]; mirror: string; sync: string | null; summary: string }
interface Plan { id: string; title: string; hm: string; source: string }

const plansOf = (t: SystemTimes): Plan[] => [
  ...t.learning.map((hm) => ({ id: `sys-learning-${hm}`, title: `Learning pass: read what the scrapers found (${hm})`, hm, source: 'knowledge-desk' })),
  { id: `sys-mirror-${t.mirror}`, title: `Orbit Mirror analyses the day (${t.mirror})`, hm: t.mirror, source: 'mirror' },
  ...(t.sync ? [{ id: `sys-sync-${t.sync}`, title: `GitHub sync: push, check, clean (${t.sync})`, hm: t.sync, source: 'github-sync' }] : []),
  { id: `sys-summary-${t.summary}`, title: `Summarise old chats and research (${t.summary})`, hm: t.summary, source: 'chat-summary' }
]
const msOf = (day: string, hm: string): number => { const [y, m, d] = day.split('-').map(Number); const [h, mi] = hm.split(':').map(Number); return new Date(y!, m! - 1, d!, h, mi).getTime() }

/**
 * The system's own steps as tasks on Xomni Work (B-08): each learning time, the Mirror, the sync and the old-chat summary, with their real times.
 * Nothing is wired into those jobs: a task is `done` when the job wrote its own line to the journal after its time, `missed` when two hours passed without one,
 * `open` before. Only lines the system wrote itself are changed; a mark made by the owner or an agent is left as it is.
 */
export class SystemTasks {
  constructor(private readonly d: { journal: WorkJournal; times: () => SystemTimes; now?: () => number }) {}
  private now = (): number => (this.d.now ?? Date.now)()

  tick(): number {
    const now = this.now(); const day = localDay(now); const events = this.d.journal.readDay(day)
    const tasks = new Map(rollupDay(day, events).tasks.map((t) => [t.taskId, t])); let wrote = 0
    const write = (p: Plan, status: WorkEvent['status']): void => { const r = this.d.journal.record({ kind: 'task', title: p.title, taskId: p.id, status, detail: `at ${p.hm}`, cardId: 'app' }, 'system'); if (r.ok) wrote++ }
    for (const p of plansOf(this.d.times())) {
      const have = tasks.get(p.id); if (have && have.source !== 'system') continue // the owner or an agent decided
      const at = msOf(day, p.hm)
      const ran = events.some((e) => e.kind !== 'task' && e.source === p.source && e.t >= at - 60_000 && e.status !== 'missed')
      const want: WorkEvent['status'] = ran ? 'done' : now > at + WINDOW_MS ? 'missed' : 'open'
      if (!have || have.status !== want) write(p, want)
    }
    return wrote
  }
}
