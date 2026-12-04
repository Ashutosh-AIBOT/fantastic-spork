import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'

export type CodingController = 'Xomni' | 'Hermes' | 'OpenClaw' | 'Antigravity' | 'Claude'
export type VsCodeAgentKind = 'opencode' | 'antigravity'
export type GoalStepStatus = 'pending' | 'in_progress' | 'ready_for_review' | 'blocked' | 'done' | 'needs_fix'

export interface GoalStep {
  id: string
  title: string
  status: GoalStepStatus
  notes?: string
}

export interface FreelancerGoalsState {
  cardId: string
  cardName: string
  workspacePath: string
  requirementsDir: string
  activeController: CodingController
  vscodeAgent?: VsCodeAgentKind
  verifyCommand?: string
  verifyUrl?: string
  completionPercent: number
  steps: GoalStep[]
  lastVerify?: { testsOk: boolean; browserOk: boolean; screenshotPath?: string; summary: string }
  lastReport?: { stepId: string; status: 'ready_for_review' | 'blocked'; summary?: string; reportedBy?: string; at: number }
  updatedAt: number
}

const safeId = (s: string): string => s.replace(/[^a-z0-9._-]/gi, '_').slice(0, 80) || 'freelancer'
export const freelancerWorkspaceRoot = (cardId: string, baseDir?: string): string =>
  join(baseDir ?? join(homedir(), '.cosmic', 'freelancer-workspaces'), safeId(cardId))

const calcPct = (steps: GoalStep[]): number =>
  steps.length === 0 ? 0 : Math.round((steps.filter((s) => s.status === 'done').length / steps.length) * 100)

const writeGoals = (cardId: string, state: FreelancerGoalsState, baseDir?: string): FreelancerGoalsState => {
  atomicWriteFileSync(join(freelancerWorkspaceRoot(cardId, baseDir), 'goals.json'), JSON.stringify(state, null, 2), { mode: 0o600 })
  return state
}

export function readFreelancerGoals(cardId: string, baseDir?: string): FreelancerGoalsState | null {
  const file = join(freelancerWorkspaceRoot(cardId, baseDir), 'goals.json')
  if (!existsSync(file)) return null
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as FreelancerGoalsState
  } catch {
    return null
  }
}

export function initFreelancerGoals(opts: {
  cardId: string
  cardName: string
  workspacePath: string
  requirementsText: string
  steps: string[]
  controller?: CodingController
  vscodeAgent?: VsCodeAgentKind
  verifyCommand?: string
  verifyUrl?: string
  baseDir?: string
}): FreelancerGoalsState {
  const root = freelancerWorkspaceRoot(opts.cardId, opts.baseDir)
  const reqDir = join(root, 'requirements')
  mkdirSync(reqDir, { recursive: true, mode: 0o700 })
  mkdirSync(opts.workspacePath, { recursive: true })

  atomicWriteFileSync(join(reqDir, 'REQUIREMENTS.md'), `# ${opts.cardName} · Requirements\n\n${opts.requirementsText.trim()}\n`, { mode: 0o600 })

  const stepObjs: GoalStep[] = opts.steps.map((title, i) => ({ id: `step_${i + 1}`, title: title.trim(), status: 'pending' }))
  const state: FreelancerGoalsState = {
    cardId: opts.cardId,
    cardName: opts.cardName,
    workspacePath: opts.workspacePath,
    requirementsDir: reqDir,
    activeController: opts.controller ?? 'Xomni',
    vscodeAgent: opts.vscodeAgent ?? 'opencode',
    ...(opts.verifyCommand ? { verifyCommand: opts.verifyCommand } : {}),
    ...(opts.verifyUrl ? { verifyUrl: opts.verifyUrl } : {}),
    completionPercent: 0,
    steps: stepObjs,
    updatedAt: Date.now()
  }
  return writeGoals(opts.cardId, state, opts.baseDir)
}

export function updateGoalStep(
  cardId: string,
  stepId: string,
  status: GoalStepStatus,
  notes?: string,
  verify?: FreelancerGoalsState['lastVerify'],
  baseDir?: string
): FreelancerGoalsState {
  const cur = readFreelancerGoals(cardId, baseDir)
  if (!cur) throw new Error(`No goals initialized yet for card ${cardId}`)
  const steps = cur.steps.map((s) => (s.id === stepId ? { ...s, status, ...(notes ? { notes } : {}) } : s))
  return writeGoals(cardId, {
    ...cur,
    steps,
    completionPercent: calcPct(steps),
    ...(verify ? { lastVerify: verify } : {}),
    updatedAt: Date.now()
  }, baseDir)
}

export function updateGoalsConfig(
  cardId: string,
  patch: Partial<Pick<FreelancerGoalsState, 'vscodeAgent' | 'verifyCommand' | 'verifyUrl'>>,
  baseDir?: string
): FreelancerGoalsState {
  const cur = readFreelancerGoals(cardId, baseDir)
  if (!cur) throw new Error(`No goals initialized yet for card ${cardId}`)
  return writeGoals(cardId, { ...cur, ...patch, updatedAt: Date.now() }, baseDir)
}

export function recordGoalStepReport(
  cardId: string,
  report: { stepId: string; status: 'ready_for_review' | 'blocked'; summary?: string; reportedBy?: string },
  baseDir?: string
): FreelancerGoalsState {
  const cur = readFreelancerGoals(cardId, baseDir)
  if (!cur) throw new Error(`No goals initialized yet for card ${cardId}`)
  const hasStep = cur.steps.some((s) => s.id === report.stepId)
  if (!hasStep) throw new Error(`Unknown stepId: ${report.stepId}`)
  const steps = cur.steps.map((s) =>
    s.id === report.stepId ? { ...s, status: report.status, ...(report.summary ? { notes: report.summary } : {}) } : s
  )
  return writeGoals(cardId, {
    ...cur,
    steps,
    completionPercent: calcPct(steps),
    lastReport: { ...report, at: Date.now() },
    updatedAt: Date.now()
  }, baseDir)
}

export function addFixGoalStep(cardId: string, title: string, notes: string, baseDir?: string): FreelancerGoalsState {
  const cur = readFreelancerGoals(cardId, baseDir)
  if (!cur) throw new Error(`No goals initialized yet for card ${cardId}`)
  const steps: GoalStep[] = [...cur.steps, { id: `fix_${Date.now().toString(36)}`, title, status: 'needs_fix', notes }]
  return writeGoals(cardId, { ...cur, steps, completionPercent: calcPct(steps), updatedAt: Date.now() }, baseDir)
}

export function handoverGoalsController(cardId: string, toController: CodingController, baseDir?: string): FreelancerGoalsState {
  const cur = readFreelancerGoals(cardId, baseDir)
  if (!cur) throw new Error(`No goals initialized yet for card ${cardId}`)
  return writeGoals(cardId, { ...cur, activeController: toController, updatedAt: Date.now() }, baseDir)
}

export function listAllFreelancerGoals(baseDir?: string): FreelancerGoalsState[] {
  const root = baseDir ?? join(homedir(), '.cosmic', 'freelancer-workspaces')
  if (!existsSync(root)) return []
  try {
    return readdirSync(root)
      .map((dir) => {
        const f = join(root, dir, 'goals.json')
        if (!existsSync(f)) return null
        try { return JSON.parse(readFileSync(f, 'utf8')) as FreelancerGoalsState } catch { return null }
      })
      .filter((x): x is FreelancerGoalsState => Boolean(x))
      .sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}
