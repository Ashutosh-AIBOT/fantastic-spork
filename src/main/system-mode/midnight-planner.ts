import type { DayExecutionResult, DayGoalNode, GoalComment, MyGoalsDocument } from '../../shared/my-goals'

function findTodayGoalNode(doc: MyGoalsDocument, today: string): DayGoalNode | null {
  const plan = doc.versions?.find((v) => v.version === doc.currentVersion)?.plan ?? doc.versions?.[doc.versions.length - 1]?.plan
  for (const m of plan?.months ?? []) {
    for (const w of m.weeks ?? []) {
      for (const d of w.days ?? []) {
        if (d.date === today) return d
      }
    }
  }
  return null
}

function previousDate(today: string): string {
  const dt = new Date(`${today}T00:00:00Z`)
  if (Number.isNaN(dt.getTime())) return today
  dt.setUTCDate(dt.getUTCDate() - 1)
  return dt.toISOString().slice(0, 10)
}

export interface MidnightRolloverSummary {
  today: string
  yesterday: string
  yesterdayStatus: 'completed' | 'partial' | 'missed' | 'none'
  humanDoneCount: number
  aiDoneCount: number
  plannedTasks: string[]
  improvementFocus: string
}

/**
 * Automatically plans the new day at 12:00 AM rollover (or first launch/wake after midnight)
 * after analyzing yesterday's work, updating yesterday's completion status, and computing
 * the Human vs AI comparison for the Xomni Dashboard.
 */
export async function ensureMidnightDailyPlan(opts: {
  personId: string
  today: string
  getGoals: (personId: string) => Promise<MyGoalsDocument>
  saveDayResult?: (
    personId: string,
    date: string,
    patch: Partial<Omit<DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>>,
    actor: string
  ) => Promise<MyGoalsDocument>
  recordJournal?: (e: { kind: 'plan' | 'task'; title: string; detail?: string; source: string }) => void
  onRolloverSummary?: (summary: MidnightRolloverSummary) => void | Promise<void>
  /** Extra context (e.g. this card's own scope) noted alongside the plan. */
  scopeContext?: string
  /** When provided and it resolves non-null, its tasks replace the hardcoded fallback plan below. */
  generatePlan?: (ctx: { scopeContext: string; yesterdayStatus: MidnightRolloverSummary['yesterdayStatus']; humanDoneCount: number; aiDoneCount: number }) => Promise<{ summary: string; tasks: string[] } | null>
}): Promise<boolean> {
  if (!opts.saveDayResult) return false
  try {
    const doc = await opts.getGoals(opts.personId)
    const existing = doc.resultsByDate?.[opts.today]
    if (existing && (existing.notes.length > 0 || existing.actualDonePoints.length > 0)) return false

    const yesterday = previousDate(opts.today)
    const yResult = doc.resultsByDate?.[yesterday]
    let yesterdayStatus: MidnightRolloverSummary['yesterdayStatus'] = 'none'
    let humanDoneCount = 0
    let aiDoneCount = 0

    if (yResult) {
      const done = yResult.actualDonePoints ?? []
      humanDoneCount = done.filter((d) => !d.toLowerCase().includes('[ai]')).length
      aiDoneCount = done.filter((d) => d.toLowerCase().includes('[ai]')).length
      const plannedCount = Math.max(0, (yResult.notes?.length ?? 0) - 1)
      yesterdayStatus = done.length === 0 ? 'missed' : plannedCount > 0 && done.length >= plannedCount ? 'completed' : 'partial'
      if (yResult.status === 'pending') {
        await opts.saveDayResult(opts.personId, yesterday, { status: yesterdayStatus }, 'system-mode:midnight')
      }
    }

    const improvementFocus =
      humanDoneCount + aiDoneCount === 0
        ? 'Start with 1 high-leverage Stage 1 task + 1 automated AI research/coding pass.'
        : humanDoneCount > aiDoneCount
          ? 'Delegate more research, scraping, and coding checks to AI agents today.'
          : 'Focus human time on high-value decisions, client replies, and final reviews.'

    const node = findTodayGoalNode(doc, opts.today)
    const generated = node?.points?.length ? null : await opts.generatePlan?.({ scopeContext: opts.scopeContext ?? '', yesterdayStatus, humanDoneCount, aiDoneCount }) ?? null
    const plannedTasks = node?.points?.length
      ? node.points.map((p) => (p.timeBlock ? `[${p.timeBlock}] ${p.text}` : p.text))
      : generated
        ? generated.tasks
        : [
            'Review morning Earthly Identity scan & security alerts',
            'Execute highest-leverage Stage 1 income & project tasks',
            'Review 2h-2h30m scraped news, jobs & evening card improvements'
          ]

    const nowIso = new Date().toISOString()
    const notes: GoalComment[] = [
      ...(opts.scopeContext ? [{ id: `auto-scope-${opts.today}`, at: nowIso, author: 'system-mode:midnight', text: opts.scopeContext }] : []),
      { id: `auto-hdr-${opts.today}`, at: nowIso, author: 'system-mode:midnight', text: `12:00 AM Auto-Plan (${opts.today}) | Yesterday (${yesterday}): ${yesterdayStatus} | Human: ${humanDoneCount}, AI: ${aiDoneCount}` },
      ...(generated ? [{ id: `auto-gen-${opts.today}`, at: nowIso, author: 'system-mode:midnight', text: generated.summary }] : []),
      { id: `auto-imp-${opts.today}`, at: nowIso, author: 'system-mode:midnight', text: `Improvement Focus: ${improvementFocus}` },
      ...plannedTasks.map((t, idx) => ({ id: `auto-${opts.today}-${idx + 1}`, at: nowIso, author: 'system-mode:midnight', text: `${idx + 1}. ${t}` }))
    ]

    await opts.saveDayResult(opts.personId, opts.today, { status: 'pending', notes }, 'system-mode:midnight')
    opts.recordJournal?.({
      kind: 'plan',
      title: `12:00 AM Auto-Plan (${opts.today})`,
      detail: `Yesterday (${yesterday}): ${yesterdayStatus} (Human ${humanDoneCount} vs AI ${aiDoneCount}). ${improvementFocus}`,
      source: 'system-mode:midnight'
    })
    await opts.onRolloverSummary?.({
      today: opts.today,
      yesterday,
      yesterdayStatus,
      humanDoneCount,
      aiDoneCount,
      plannedTasks,
      improvementFocus
    })
    return true
  } catch {
    return false
  }
}
