import { join } from 'node:path'
import type { MyGoalsDocument } from '../../shared/my-goals'
import type { WorkEvent } from '../../shared/report-centre'
import type { PlanTask } from '../../shared/day-plan'
import { isScheduleDue, localDateIso, nextJitteredRunIso, type HourlyDeltaEntry, type SystemModeState, type SystemQueueTask } from '../../shared/system-mode'
import { IpcChannels, type PeopleResult } from '../../shared/ipc-contract'
import { handleInvoke } from '../ipc/handle'
import { MyGoalsStore } from '../people/my-goals-store'
import { computeTwoHourlyDelta } from './delta-analyzer'
import { ensureMidnightDailyPlan } from './midnight-planner'
import { buildDailySystemQueue, processQueueStep, type QueueCardRef, type TaskRunResult } from './queue'
import { SystemModeStore, type StoredPersonSystemMode } from './store'

/** The card-scoped day plan `DailyCardPlanner` already wrote, if any, for `cardId` on `today`. */
export async function getCardDailyPlan(userData: string, cardId: string, today: string): Promise<{ date: string; summary: string; tasks: PlanTask[] } | null> {
  const store = new MyGoalsStore(join(userData, 'card-goals.json'))
  const doc = await store.get(cardId)
  const result = doc.resultsByDate?.[today]
  if (!result || !result.notes.length) return null
  return { date: today, summary: result.notes.map((n) => n.text).join('\n'), tasks: [] }
}

export interface SystemModeDeps {
  userData: string
  ownerId: string
  getGoals: (personId: string) => Promise<MyGoalsDocument>
  saveDayResult?: (
    personId: string,
    date: string,
    patch: Partial<Omit<import('../../shared/my-goals').DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>>,
    actor: string
  ) => Promise<MyGoalsDocument>
  getWorkEvents: (day: string) => WorkEvent[]
  getCards: (personId: string) => QueueCardRef[]
  runEarthScan: () => Promise<{ ok: boolean; summary: string }>
  runXomniTask?: (task: SystemQueueTask) => Promise<string>
  /** One shared scan + every non-owner card's own scope-aware day plan — runs once per calendar day. */
  runDailyCardPlans?: () => Promise<string[]>
  isBusy: () => { busy: boolean; reason?: string }
  recordJournal?: (e: { kind: 'plan' | 'task'; title: string; detail?: string; source: string }) => void
  now?: () => Date
  rng?: () => number
  log?: (msg: string) => void
}

const wrapIpc = async <T>(fn: () => Promise<T> | T): Promise<PeopleResult<T>> => {
  try { return { ok: true, value: await fn() } } catch (e) { return { ok: false, error: e instanceof Error ? e.message : String(e) } }
}

/** Orchestrates auto-started System Mode, Identity-first wakeups, jittered 2h-2h30m schedules, and delta logs. */
export class SystemModeService {
  private readonly store: SystemModeStore
  private readonly cardGoalsStore: MyGoalsStore
  private timer: NodeJS.Timeout | null = null
  private busyRun = false
  private dailyCardPlansDate: string | null = null

  constructor(private readonly deps: SystemModeDeps) {
    this.store = new SystemModeStore(join(deps.userData, 'system-mode.json'), deps.log)
    this.cardGoalsStore = new MyGoalsStore(join(deps.userData, 'card-goals.json'))
  }

  private now = (): Date => this.deps.now?.() ?? new Date()

  private ensureToday(personId: string): StoredPersonSystemMode {
    const now = this.now()
    const today = localDateIso(now)
    const cur = this.store.get(personId, now)
    const resumeGapMinutes = cur.lastSeenAt ? Math.max(0, Math.round((now.getTime() - Date.parse(cur.lastSeenAt)) / 60_000)) : 0
    const queue = buildDailySystemQueue(today, this.deps.getCards(personId), cur.queue)
    const needsMidnightPlan = cur.midnightPlannedDate !== today
    const saved = this.store.save(personId, {
      ...cur,
      active: true,
      todayDate: today,
      midnightPlannedDate: today,
      resumeGapMinutes: resumeGapMinutes || cur.resumeGapMinutes,
      nextAnalysisAt: cur.nextAnalysisAt ?? nextJitteredRunIso(now, 120, 150, this.deps.rng),
      queue
    })
    if (needsMidnightPlan) {
      void ensureMidnightDailyPlan({
        personId,
        today,
        getGoals: this.deps.getGoals,
        saveDayResult: this.deps.saveDayResult,
        recordJournal: this.deps.recordJournal
      })
    }
    return saved
  }

  /** Returns public System Mode state for `personId`. */
  getState(personId: string): SystemModeState { return this.store.toPublicState(this.ensureToday(personId)) }

  /** Enables or pauses a specific System Mode schedule task (controllable from UI or Card MCP). */
  setTaskEnabled(personId: string, taskId: string, enabled: boolean): SystemModeState {
    const cur = this.ensureToday(personId)
    const queue = cur.queue.map((t) => (t.id === taskId ? { ...t, enabled } : t))
    return this.store.toPublicState(this.store.save(personId, { ...cur, queue }))
  }

  private async executeTask(state: StoredPersonSystemMode, task: SystemQueueTask): Promise<TaskRunResult> {
    const g = this.deps.isBusy()
    if (g.busy) return { status: 'deferred', reason: g.reason || 'Laptop busy — deferred for retry' }

    if (task.role === 'earth-identity') {
      const res = await this.deps.runEarthScan()
      state.earthScan = { status: res.ok ? 'done' : 'deferred', lastScannedAt: this.now().toISOString(), summary: res.summary, routedToWorkspace: false }
      return res.ok ? { status: 'done', reason: res.summary, response: res.summary } : { status: 'deferred', reason: res.summary }
    }
    if (task.role === 'workspace-card' && task.cardId === 'workspace') {
      if (state.earthScan.status !== 'done') return { status: 'deferred', reason: 'Waiting for Earthly Identity scan' }
      state.earthScan.routedToWorkspace = true
      const msg = `Relayed Earthly scan to Workspace: ${state.earthScan.summary}`
      return { status: 'done', reason: msg, response: msg }
    }
    if (task.role === 'profile-home' && task.id.includes('earth-handoff')) {
      if (!state.earthScan.routedToWorkspace) return { status: 'deferred', reason: 'Waiting for Workspace agent relay' }
      const msg = `Workspace agent reported: ${state.earthScan.summary}`
      return { status: 'done', reason: msg, response: msg }
    }

    const reply = await this.deps.runXomniTask?.(task)
    const response = reply?.trim() || `${task.level} schedule checked by Xomni`
    return { status: 'done', reason: response, response }
  }

  /** Runs all due & deferred tasks in non-blocking order (Identity first). */
  async runQueue(personId: string): Promise<SystemModeState> {
    const cur = this.ensureToday(personId)
    const nextQueue = await processQueueStep(cur.queue, (t) => this.executeTask(cur, t), this.now(), this.deps.rng)
    return this.store.toPublicState(this.store.save(personId, { ...cur, queue: nextQueue, lastSeenAt: this.now().toISOString() }))
  }

  /** Runs 2h-2h30m delta-only progress analysis for `personId` and logs improvements. */
  async runDelta(personId: string, trigger: HourlyDeltaEntry['trigger'] = 'manual'): Promise<SystemModeState> {
    const cur = this.ensureToday(personId)
    const now = this.now()
    const today = localDateIso(now)
    const [goalsDoc, workEvents] = await Promise.all([this.deps.getGoals(personId), Promise.resolve(this.deps.getWorkEvents(today))])
    const cards = this.deps.getCards(personId).map((c) => ({ cardId: c.cardId, cardLabel: c.label }))
    const cardGoalsEntries = await Promise.all(cards.map(async (c) => [c.cardId, await this.cardGoalsStore.get(c.cardId)] as const))
    const cardGoals = Object.fromEntries(cardGoalsEntries)
    const updated = computeTwoHourlyDelta({ personId, state: cur, goalsDoc, workEvents, cards, trigger, now, rng: this.deps.rng, cardGoals })
    const saved = this.store.save(personId, { ...updated, lastSeenAt: now.toISOString() })
    const latest = saved.deltasByDate[today]?.[0]
    if (latest) this.deps.recordJournal?.({ kind: 'plan', title: `System Mode 2h delta (${latest.summaryPoints[0] ?? 'checked'})`, source: 'system-mode' })
    return this.store.toPublicState(saved)
  }

  private async runDailyCardPlansOnce(): Promise<void> {
    const today = localDateIso(this.now())
    if (!this.deps.runDailyCardPlans || this.dailyCardPlansDate === today) return
    this.dailyCardPlansDate = today
    const cardIds = await this.deps.runDailyCardPlans().catch((e) => {
      this.deps.log?.(`daily card plans failed: ${e instanceof Error ? e.message : String(e)}`)
      return []
    })
    if (cardIds.length) {
      const { BrowserWindow } = await import('electron')
      for (const w of BrowserWindow.getAllWindows()) {
        if (!w.isDestroyed()) w.webContents.send(IpcChannels.SystemModeCardPlansReady, { cardIds, date: today })
      }
    }
  }

  private async runCycle(trigger: 'startup' | 'wake' | 'scheduled-2h'): Promise<void> {
    if (this.busyRun) return
    this.busyRun = true
    try {
      await this.runDailyCardPlansOnce()
      const cur = this.ensureToday(this.deps.ownerId)
      await this.runQueue(this.deps.ownerId)
      if (isScheduleDue(cur.nextAnalysisAt, this.now()) || !cur.lastAnalysisAt) {
        await this.runDelta(this.deps.ownerId, trigger)
      }
    } catch (e) {
      this.deps.log?.(`system-mode ${trigger} tick failed: ${e instanceof Error ? e.message : String(e)}`)
    } finally { this.busyRun = false }
  }

  /** Triggers an Identity-first cycle on app startup. */
  async startupTick(): Promise<void> { await this.runCycle('startup') }
  /** Triggers an Identity-first cycle when the laptop wakes from sleep/lock. */
  async wakeTick(): Promise<void> { await this.runCycle('wake') }
  /** Periodic 60s check for deferred retries and due jittered 2h-2h30m schedules. */
  async scheduledTick(): Promise<void> { await this.runCycle('scheduled-2h') }

  /** Starts the background timer and immediately runs the startup cycle. */
  start(): void {
    void this.startupTick()
    this.timer = setInterval(() => { void this.scheduledTick() }, 60_000)
    this.timer.unref?.()
  }

  /** Stops the background timer and flushes `lastSeenAt` for shutdown gap tracking. */
  stop(): void {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.store.touchSeenAll(this.now().toISOString())
  }
}

let activeSystemMode: SystemModeService | null = null
/** Returns the active SystemModeService singleton if initialized. */
export const getSystemModeService = (): SystemModeService | null => activeSystemMode

/** Initializes System Mode, registers IPC handlers, and starts the background scheduler. */
export function startSystemMode(deps: SystemModeDeps): SystemModeService {
  activeSystemMode?.stop()
  const svc = new SystemModeService(deps)
  activeSystemMode = svc
  handleInvoke(IpcChannels.SystemModeGet, (id: string) => wrapIpc(() => svc.getState(String(id || deps.ownerId))))
  handleInvoke(IpcChannels.SystemModeRunDelta, (id: string) => wrapIpc(() => svc.runDelta(String(id || deps.ownerId), 'manual')))
  handleInvoke(IpcChannels.SystemModeRunQueue, (id: string) => wrapIpc(() => svc.runQueue(String(id || deps.ownerId))))
  handleInvoke(IpcChannels.SystemModeToggleTask, (p: { personId: string; taskId: string; enabled: boolean }) => wrapIpc(() => svc.setTaskEnabled(String(p?.personId || deps.ownerId), String(p?.taskId ?? ''), Boolean(p?.enabled))))
  handleInvoke(IpcChannels.SystemModeCardPlanGet, (cardId: string) => wrapIpc(() => getCardDailyPlan(deps.userData, String(cardId ?? ''), localDateIso(deps.now?.() ?? new Date()))))
  svc.start()
  return svc
}
