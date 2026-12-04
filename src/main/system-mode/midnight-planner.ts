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

/**
 * Automatically plans the new day at 12:00 AM rollover (or first launch/wake after midnight)
 * without requiring manual "Plan my day" / "Review my plan" button clicks.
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
}): Promise<boolean> {
  if (!opts.saveDayResult) return false
  try {
    const doc = await opts.getGoals(opts.personId)
    const existing = doc.resultsByDate?.[opts.today]
    if (existing && (existing.notes.length > 0 || existing.actualDonePoints.length > 0)) return false

    const node = findTodayGoalNode(doc, opts.today)
    const plannedTasks = node?.points?.length
      ? node.points.map((p) => (p.timeBlock ? `[${p.timeBlock}] ${p.text}` : p.text))
      : [
          'Review morning Earthly Identity scan & security alerts',
          'Execute highest-leverage Stage 1 income & project tasks',
          'Review 2h-2h30m scraped news, jobs & evening card improvements'
        ]

    const nowIso = new Date().toISOString()
    const notes: GoalComment[] = [
      { id: `auto-hdr-${opts.today}`, at: nowIso, author: 'system-mode:midnight', text: `12:00 AM Auto-Plan (${opts.today}):` },
      ...plannedTasks.map((t, idx) => ({ id: `auto-${opts.today}-${idx + 1}`, at: nowIso, author: 'system-mode:midnight', text: `${idx + 1}. ${t}` }))
    ]

    await opts.saveDayResult(opts.personId, opts.today, { status: 'pending', notes }, 'system-mode:midnight')
    opts.recordJournal?.({
      kind: 'plan',
      title: `12:00 AM Auto-Plan (${opts.today})`,
      detail: `Generated ${plannedTasks.length} daily task(s) automatically on new-day rollover.`,
      source: 'system-mode:midnight'
    })
    return true
  } catch {
    return false
  }
}
