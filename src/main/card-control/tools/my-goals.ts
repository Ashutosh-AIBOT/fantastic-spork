import type { DayExecutionResult, DayGoalNode, DayResultStatus, MyGoalsDocument, YearGoalPlan } from '../../../shared/my-goals'
import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

const need = (d: CardControlDeps): NonNullable<CardControlDeps['myGoals']> => {
  if (!d.myGoals) throw new Error('MyGoals store is not ready yet.')
  return d.myGoals
}

/** Hierarchical Year -> 12 Months -> Weeks -> Day planning tools with automatic versioning & immutable daily results. */
export function myGoalsTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'get_my_goals',
      title: 'Read MyGoals hierarchical plan & daily results',
      tier: 'read',
      description: 'Reads the Year -> 12 Months -> Weeks -> Day plan (latest or specific version), version summary, and date-keyed daily execution results.',
      input: {
        type: 'object',
        properties: {
          version: { type: 'integer', minimum: 1 },
          month: { type: 'integer', minimum: 1, maximum: 12 },
          date: { type: 'string', maxLength: 10 }
        }
      },
      run: async (a, ctx) => {
        const doc: MyGoalsDocument = await need(d).get(ctx.personId)
        const vNum = typeof a.version === 'number' ? a.version : doc.currentVersion
        const entry = doc.versions.find((v) => v.version === vNum) ?? doc.versions.at(-1)!
        const plan = entry.plan
        if (typeof a.date === 'string' && a.date.trim()) {
          const dt = a.date.trim()
          const dayNode = plan.months.flatMap((m) => m.weeks).flatMap((w) => w.days).find((x) => x.date === dt) ?? null
          return { version: entry.version, date: dt, dayPlan: dayNode, dayResult: doc.resultsByDate[dt] ?? null }
        }
        if (typeof a.month === 'number') {
          const monthNode = plan.months.find((m) => m.month === a.month) ?? null
          return { version: entry.version, yearTarget: plan.yearTarget, month: monthNode, resultsByDate: doc.resultsByDate }
        }
        return {
          currentVersion: doc.currentVersion,
          activeVersion: { version: entry.version, createdAt: entry.createdAt, author: entry.author, changeNote: entry.changeNote },
          plan,
          resultsByDate: doc.resultsByDate,
          versionsCount: doc.versions.length
        }
      }
    },
    {
      name: 'list_my_goals_versions',
      title: 'List MyGoals plan version history',
      tier: 'read',
      description: 'Lists every saved plan version (even single-day edits create a new version) with timestamp, author, and changeNote.',
      input: { type: 'object', properties: {} },
      run: async (_a, ctx) => {
        const doc = await need(d).get(ctx.personId)
        return {
          currentVersion: doc.currentVersion,
          versions: doc.versions.map((v) => ({ version: v.version, createdAt: v.createdAt, author: v.author, changeNote: v.changeNote }))
        }
      }
    },
    {
      name: 'save_my_goals_plan',
      title: 'Create or update MyGoals plan (creates new version)',
      tier: 'write',
      description: 'Updates Year, Month (1-12), Week, or a single Day plan. Automatically saves a new plan version (vN+1) while keeping all past daily execution results unchanged.',
      input: {
        type: 'object',
        properties: {
          changeNote: { type: 'string', maxLength: 300 },
          plan: { type: 'object', description: 'Full YearGoalPlan replacement' },
          yearTarget: { type: 'string', maxLength: 2000 },
          month: { type: 'integer', minimum: 1, maximum: 12 },
          monthTarget: { type: 'string', maxLength: 2000 },
          week: { type: 'integer', minimum: 1, maximum: 5 },
          day: { type: 'object', description: 'Single DayGoalNode { date, title, objective, points, resources, comments } to upsert inside month/week.' }
        },
        required: ['changeNote']
      },
      run: async (a, ctx) => {
        const store = need(d)
        const doc = await store.get(ctx.personId)
        const latest = structuredClone((doc.versions.find((v) => v.version === doc.currentVersion) ?? doc.versions.at(-1)!).plan) as YearGoalPlan
        if (a.plan && typeof a.plan === 'object') {
          const saved = await store.savePlan(ctx.personId, a.plan as YearGoalPlan, ctx.caller, String(a.changeNote))
          return { currentVersion: saved.currentVersion, versionEntry: saved.versions.at(-1) }
        }
        if (typeof a.yearTarget === 'string') latest.yearTarget = a.yearTarget.trim()
        if (typeof a.month === 'number') {
          const m = latest.months.find((x) => x.month === a.month)
          if (m) {
            if (typeof a.monthTarget === 'string') m.target = a.monthTarget.trim()
            if (a.day && typeof a.day === 'object') {
              const dNode = a.day as DayGoalNode
              const wNum = typeof a.week === 'number' ? a.week : 1
              let wk = m.weeks.find((w) => w.week === wNum)
              if (!wk) {
                wk = { week: wNum, title: `Week ${wNum}`, startDate: dNode.date, endDate: dNode.date, target: '', deliverables: [], comments: [], days: [] }
                m.weeks.push(wk)
              }
              const idx = wk.days.findIndex((x) => x.date === dNode.date)
              if (idx >= 0) wk.days[idx] = dNode
              else wk.days.push(dNode)
            }
          }
        }
        const saved = await store.savePlan(ctx.personId, latest, ctx.caller, String(a.changeNote))
        return { currentVersion: saved.currentVersion, versionEntry: saved.versions.at(-1) }
      }
    },
    {
      name: 'log_my_goals_day_result',
      title: 'Log or update a day execution result in MyGoals',
      tier: 'write',
      description: 'Records or updates what actually happened on a calendar date (YYYY-MM-DD), including extra work done, blockers, hours, score, and comments. Never overwritten by future plan edits.',
      input: {
        type: 'object',
        properties: {
          date: { type: 'string', maxLength: 10 },
          status: { type: 'string', enum: ['pending', 'partial', 'completed', 'exceeded', 'missed'] },
          actualDonePoints: { type: 'array', items: { type: 'string' }, maxItems: 50 },
          extraWorkDone: { type: 'array', items: { type: 'string' }, maxItems: 50 },
          blockers: { type: 'array', items: { type: 'string' }, maxItems: 30 },
          hoursSpent: { type: 'integer', minimum: 0, maximum: 24 },
          score: { type: 'integer', minimum: 0, maximum: 100 },
          note: { type: 'string', maxLength: 2000 }
        },
        required: ['date']
      },
      run: async (a, ctx) => {
        const store = need(d)
        const dt = String(a.date).trim()
        const existing = (await store.get(ctx.personId)).resultsByDate[dt]
        const noteText = typeof a.note === 'string' && a.note.trim() ? a.note.trim() : null
        const notes = noteText
          ? [...(existing?.notes ?? []), { id: `n_${Date.now().toString(36)}`, at: new Date().toISOString(), author: ctx.caller, text: noteText }]
          : existing?.notes
        const patch: Partial<Omit<DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>> = {
          ...(typeof a.status === 'string' ? { status: a.status as DayResultStatus } : {}),
          ...(Array.isArray(a.actualDonePoints) ? { actualDonePoints: a.actualDonePoints.map(String) } : {}),
          ...(Array.isArray(a.extraWorkDone) ? { extraWorkDone: a.extraWorkDone.map(String) } : {}),
          ...(Array.isArray(a.blockers) ? { blockers: a.blockers.map(String) } : {}),
          ...(typeof a.hoursSpent === 'number' ? { hoursSpent: a.hoursSpent } : {}),
          ...(typeof a.score === 'number' ? { score: a.score } : {}),
          ...(notes ? { notes } : {})
        }
        const saved = await store.upsertDayResult(ctx.personId, dt, patch, ctx.caller)
        return saved.resultsByDate[dt]
      }
    }
  ]
}
