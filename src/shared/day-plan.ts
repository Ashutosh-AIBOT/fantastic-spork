/** A task of the day plan, and the reader of the machine-readable block a Goals answer ends with. Shared by the app and the day brain. */
export interface PlanTask { title: string; minutes: number; priority: 1 | 2 | 3; card?: string; reason?: string; goal?: string; /** "HH:MM": must start then (a meeting, an existing schedule). */ fixedAt?: string }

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
      return [{ title: o.title.trim().slice(0, 140), minutes, priority: o.priority === 1 || o.priority === 3 ? o.priority : 2, ...(typeof o.card === 'string' && o.card.trim() ? { card: o.card.trim().slice(0, 80) } : {}), reason: typeof o.reason === 'string' ? o.reason.slice(0, 200) : undefined, goal: typeof o.goal === 'string' ? o.goal.slice(0, 120) : undefined, fixedAt: typeof o.fixedAt === 'string' && /^\d{2}:\d{2}$/.test(o.fixedAt) ? o.fixedAt : undefined }]
    }).slice(0, 20)
    return { text, tasks }
  } catch { return { text, tasks: [] } }
}
