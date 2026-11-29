/**
 * The day planner (ticket D3): puts tasks on today's clock without overlaps and with small, even gaps.
 * Pure: the same tasks and options give the same plan, so it can be tested and re-run at every review.
 */
export interface PlanTask { title: string; minutes: number; priority: 1 | 2 | 3; reason?: string; goal?: string; /** "HH:MM": must start then (a meeting, an existing schedule). */ fixedAt?: string }
export interface PlannedTask extends PlanTask { start: string; end: string }
export interface DayPlan { plan: PlannedTask[]; dropped: PlanTask[]; /** Minutes of free time between neighbouring tasks, in order. */ gaps: number[]; totalMinutes: number }
export interface PlanOptions { start?: string; end?: string; gapMin?: number; now?: Date }

const toMin = (t: string): number => { const [h, m] = t.split(':').map(Number); return (h ?? 0) * 60 + (m ?? 0) }
const hhmm = (n: number): string => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
const ceil5 = (n: number): number => Math.ceil(n / 5) * 5

export function planDay(tasks: readonly PlanTask[], o: PlanOptions = {}): DayPlan {
  const gap = o.gapMin ?? 10
  const dayStart = toMin(o.start ?? '09:00'); const dayEnd = toMin(o.end ?? '21:00')
  const nowMin = o.now ? o.now.getHours() * 60 + o.now.getMinutes() : 0
  const from = Math.max(dayStart, ceil5(nowMin))
  const busy: Array<[number, number]> = []; const placed: Array<{ t: PlanTask; s: number }> = []; const dropped: PlanTask[] = []
  const free = (s: number, e: number): boolean => busy.every(([bs, be]) => e + gap <= bs || s >= be + gap)
  const place = (t: PlanTask, s: number): void => { busy.push([s, s + t.minutes]); placed.push({ t, s }) }
  // Fixed tasks keep their time (the first of two that clash wins); the rest fill the free time by priority, then by the order given.
  for (const t of tasks.filter((x) => x.fixedAt)) { const s = toMin(t.fixedAt!); if (t.minutes > 0 && s + t.minutes <= dayEnd && s >= from && free(s, s + t.minutes)) place(t, s); else dropped.push(t) }
  const rest = tasks.map((t, i) => ({ t, i })).filter((x) => !x.t.fixedAt).sort((a, b) => a.t.priority - b.t.priority || a.i - b.i)
  for (const { t } of rest) {
    let s = from; let done = false
    while (s + t.minutes <= dayEnd && !done) {
      const clash = busy.find(([bs, be]) => !(s + t.minutes + gap <= bs || s >= be + gap))
      if (!clash) { place(t, s); done = true } else s = ceil5(clash[1] + gap)
    }
    if (!done) dropped.push(t)
  }
  placed.sort((a, b) => a.s - b.s)
  const plan = placed.map(({ t, s }) => ({ ...t, start: hhmm(s), end: hhmm(s + t.minutes) }))
  const gaps = plan.slice(1).map((t, i) => toMin(t.start) - toMin(plan[i]!.end))
  return { plan, dropped, gaps, totalMinutes: plan.reduce((a, t) => a + t.minutes, 0) }
}

/** The machine-readable block the Goals prompt asks the agent to end with: ```json [{"title","minutes","priority"}]```. */
export function extractPlan(reply: string): { text: string; tasks: PlanTask[] } {
  const m = /```json\s*([\s\S]*?)```/i.exec(reply)
  if (!m) return { text: reply, tasks: [] }
  const text = reply.replace(m[0], '').replace(/\n{3,}/g, '\n\n').trim()
  try {
    const v = JSON.parse(m[1]!) as unknown
    const tasks = (Array.isArray(v) ? v : []).flatMap((x): PlanTask[] => {
      const o = x as Partial<PlanTask>
      const minutes = Math.round(Number(o.minutes))
      if (typeof o.title !== 'string' || !o.title.trim() || !(minutes >= 5 && minutes <= 480)) return []
      return [{ title: o.title.trim().slice(0, 140), minutes, priority: o.priority === 1 || o.priority === 3 ? o.priority : 2, reason: typeof o.reason === 'string' ? o.reason.slice(0, 200) : undefined, goal: typeof o.goal === 'string' ? o.goal.slice(0, 120) : undefined, fixedAt: typeof o.fixedAt === 'string' && /^\d{2}:\d{2}$/.test(o.fixedAt) ? o.fixedAt : undefined }]
    }).slice(0, 20)
    return { text, tasks }
  } catch { return { text, tasks: [] } }
}
