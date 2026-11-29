import { STAGES, STAGE_STATUS } from './person-home'
import { GOAL_HEADLINE, goalFrom, stageKey } from './profile-schema'

/** One thing Xomni (or any agent on the card MCP) did. The Report Centre's Xomni Work page is these, per day. */
export const WORK_KINDS = ['plan', 'task', 'scrape', 'cleanup', 'research', 'goal', 'target', 'note'] as const
export type WorkKind = (typeof WORK_KINDS)[number]
export const WORK_STATUS = ['open', 'done', 'missed', 'info'] as const
export type WorkStatus = (typeof WORK_STATUS)[number]
export interface WorkEvent { id: string; t: number; cardId: string; kind: WorkKind; title: string; detail?: string; status: WorkStatus; source: string; taskId?: string; goalKey?: string }
export interface TaskRow { taskId: string; title: string; status: WorkStatus; t: number; detail?: string; source: string; goalKey?: string }
export interface WorkDayView { day: string; events: WorkEvent[]; tasks: TaskRow[]; counts: Record<WorkKind, number>; done: number; open: number; missed: number }

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '')
export const localDay = (t: number): string => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

/** A validated event from untrusted input (an agent's tool call, a file line), or null with the reason. */
export function cleanWorkEvent(raw: unknown, now: number, defaults: { cardId: string; source: string }): { ok: true; event: WorkEvent } | { ok: false; error: string } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const kind = WORK_KINDS.find((k) => k === r.kind)
  if (!kind) return { ok: false, error: `kind must be one of: ${WORK_KINDS.join(', ')}.` }
  const title = text(r.title, 200)
  if (!title) return { ok: false, error: 'Give a short title.' }
  const status = WORK_STATUS.find((s) => s === r.status) ?? (kind === 'task' || kind === 'plan' ? 'open' : 'info')
  const t = typeof r.t === 'number' && Number.isFinite(r.t) && r.t > 0 && r.t <= now + 60_000 ? r.t : now
  const id = text(r.id, 60) || `${t.toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  const detail = text(r.detail, 2000)
  const taskId = text(r.taskId, 60)
  const goalKey = text(r.goalKey, 60)
  return { ok: true, event: { id, t, cardId: text(r.cardId, 120) || defaults.cardId, kind, title, ...(detail ? { detail } : {}), status, source: text(r.source, 40) || defaults.source, ...(taskId ? { taskId } : {}), ...(goalKey ? { goalKey } : {}) } }
}

/** One day: the tasks (the last event of a task wins, so "done" replaces "open"), the counts per kind, and every event newest first. */
export function rollupDay(day: string, events: readonly WorkEvent[]): WorkDayView {
  // Newest first; events written in the same millisecond keep their order in the file (the later line is newer).
  const mine = events.map((e, i) => ({ e, i })).filter((x) => localDay(x.e.t) === day).sort((a, b) => b.e.t - a.e.t || b.i - a.i).map((x) => x.e)
  const byTask = new Map<string, TaskRow>()
  for (const e of [...mine].reverse()) {
    if (e.kind !== 'task') continue
    const key = e.taskId ?? e.id
    const before = byTask.get(key)
    byTask.set(key, { taskId: key, title: e.title || before?.title || '', status: e.status, t: e.t, detail: e.detail ?? before?.detail, source: e.source, goalKey: e.goalKey ?? before?.goalKey })
  }
  const tasks = [...byTask.values()].sort((a, b) => a.t - b.t)
  const counts = Object.fromEntries(WORK_KINDS.map((k) => [k, mine.filter((e) => e.kind === k).length])) as Record<WorkKind, number>
  const n = (s: WorkStatus): number => tasks.filter((x) => x.status === s).length
  return { day, events: mine, tasks, counts, done: n('done'), open: n('open'), missed: n('missed') }
}

export interface StageProgress { n: number; target: string; unit: string; due: string; status: string; pct: number }
export interface GoalProgress { headline: string; lines: readonly string[]; stages: StageProgress[]; overallPct: number; changes: WorkEvent[] }
const PCT: Record<string, number> = { 'Not started': 0, 'On track': 50, Behind: 25, Done: 100 }

/** The life goal and the 5 stages: how far each is (from its status), and the goal changes the agents logged. */
export function goalProgress(values: Readonly<Record<string, string>>, personId: string, events: readonly WorkEvent[] = []): GoalProgress {
  const g = goalFrom(values, personId)
  const stages = Array.from({ length: STAGES }, (_, i): StageProgress => {
    const n = i + 1
    const status = (values[stageKey(n, 'Status')] ?? '').trim() || STAGE_STATUS[0]
    return { n, target: (values[stageKey(n, 'Target')] ?? '').trim(), unit: (values[stageKey(n, 'Unit')] ?? '').trim(), due: (values[stageKey(n, 'Due')] ?? '').trim(), status, pct: PCT[status] ?? 0 }
  })
  const overallPct = Math.round(stages.reduce((a, s) => a + s.pct, 0) / stages.length)
  return { headline: g.headline, lines: g.lines, stages, overallPct, changes: events.filter((e) => e.kind === 'goal' || e.kind === 'target').sort((a, b) => b.t - a.t).slice(0, 30) }
}
export { GOAL_HEADLINE }
