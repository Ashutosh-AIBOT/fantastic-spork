export interface GoalComment {
  id: string
  at: string
  author: string
  text: string
}

export interface DayPlanPoint {
  id: string
  text: string
  timeBlock?: string
  priority?: 'high' | 'medium' | 'low'
  done?: boolean
}

export interface DayGoalNode {
  date: string
  title: string
  objective: string
  points: DayPlanPoint[]
  resources: string[]
  comments: GoalComment[]
}

export interface WeekGoalNode {
  week: number
  title: string
  startDate: string
  endDate: string
  target: string
  deliverables: string[]
  comments: GoalComment[]
  days: DayGoalNode[]
}

export interface MonthGoalNode {
  month: number
  name: string
  target: string
  milestones: string[]
  metrics: string[]
  comments: GoalComment[]
  weeks: WeekGoalNode[]
}

export interface YearGoalPlan {
  year: number
  yearTarget: string
  successCriteria: string[]
  comments: GoalComment[]
  months: MonthGoalNode[]
}

export interface GoalPlanVersion {
  version: number
  createdAt: string
  author: string
  changeNote: string
  plan: YearGoalPlan
}

export type DayResultStatus = 'pending' | 'partial' | 'completed' | 'exceeded' | 'missed'

export interface DayExecutionResult {
  date: string
  planVersionAtTime: number
  status: DayResultStatus
  actualDonePoints: string[]
  extraWorkDone: string[]
  blockers: string[]
  hoursSpent?: number
  score?: number
  notes: GoalComment[]
  updatedAt: string
  updatedBy: string
}

export interface MyGoalsDocument {
  currentVersion: number
  versions: GoalPlanVersion[]
  resultsByDate: Record<string, DayExecutionResult>
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const

export function createEmptyYearPlan(year = new Date().getFullYear(), yearTarget = ''): YearGoalPlan {
  return {
    year,
    yearTarget,
    successCriteria: [],
    comments: [],
    months: MONTH_NAMES.map((name, i) => ({
      month: i + 1,
      name,
      target: '',
      milestones: [],
      metrics: [],
      comments: [],
      weeks: []
    }))
  }
}

export function createInitialMyGoalsDocument(year = new Date().getFullYear(), yearTarget = '', nowIso = new Date().toISOString()): MyGoalsDocument {
  return {
    currentVersion: 1,
    versions: [{ version: 1, createdAt: nowIso, author: 'system', changeNote: 'Initial year plan structure', plan: createEmptyYearPlan(year, yearTarget) }],
    resultsByDate: {}
  }
}

/** Creates a new versioned plan snapshot on ANY edit while keeping all past date-keyed execution results untouched. */
export function commitPlanVersion(
  doc: MyGoalsDocument,
  nextPlan: YearGoalPlan,
  author: string,
  changeNote: string,
  nowIso = new Date().toISOString()
): MyGoalsDocument {
  const version = doc.currentVersion + 1
  const entry: GoalPlanVersion = {
    version,
    createdAt: nowIso,
    author: author.slice(0, 60) || 'user',
    changeNote: changeNote.trim().slice(0, 300) || `Updated plan (v${version})`,
    plan: structuredClone(nextPlan)
  }
  return {
    ...doc,
    currentVersion: version,
    versions: [...doc.versions, entry]
  }
}

/** Records or updates a calendar day's execution result independently of plan versions. */
export function upsertDayResultInDoc(
  doc: MyGoalsDocument,
  date: string,
  patch: Partial<Omit<DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>>,
  actor: string,
  nowIso = new Date().toISOString()
): MyGoalsDocument {
  const prev = doc.resultsByDate[date]
  const next: DayExecutionResult = {
    date,
    planVersionAtTime: patch.planVersionAtTime ?? prev?.planVersionAtTime ?? doc.currentVersion,
    status: patch.status ?? prev?.status ?? 'pending',
    actualDonePoints: patch.actualDonePoints ?? prev?.actualDonePoints ?? [],
    extraWorkDone: patch.extraWorkDone ?? prev?.extraWorkDone ?? [],
    blockers: patch.blockers ?? prev?.blockers ?? [],
    ...(patch.hoursSpent !== undefined ? { hoursSpent: patch.hoursSpent } : prev?.hoursSpent !== undefined ? { hoursSpent: prev.hoursSpent } : {}),
    ...(patch.score !== undefined ? { score: patch.score } : prev?.score !== undefined ? { score: prev.score } : {}),
    notes: patch.notes ?? prev?.notes ?? [],
    updatedAt: nowIso,
    updatedBy: actor.slice(0, 60) || 'user'
  }
  return {
    ...doc,
    resultsByDate: { ...doc.resultsByDate, [date]: next }
  }
}
