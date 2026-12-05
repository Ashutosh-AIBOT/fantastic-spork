import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createInitialMyGoalsDocument } from '../../src/shared/my-goals'
import { LEVEL_SYSTEM_SCHEDULES } from '../../src/shared/system-mode'
import { systemModeTools } from '../../src/main/card-control/tools/system-mode'
import { SystemModeService } from '../../src/main/system-mode'
import { buildDailySystemQueue, processQueueStep } from '../../src/main/system-mode/queue'

describe('System Mode: Identity-first, L1-L12 jittered schedules, Card MCP & 2h-2h30m delta', () => {
  const dirs: string[] = []
  const mkDir = (): string => { const d = mkdtempSync(join(tmpdir(), 'sys-mode-')); dirs.push(d); return d }
  afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }) })

  it('orders L8 Identity FIRST, gives L1 The Void 0 schedules, and exposes cardPack:true MCP tools', () => {
    expect(LEVEL_SYSTEM_SCHEDULES.L1).toHaveLength(0)
    const queue = buildDailySystemQueue('2026-12-02', [{ cardId: 'the-void', level: 'L1', label: 'The Void' }], [])
    expect(queue.some((t) => t.level === 'L1')).toBe(false)
    expect(queue[0]!.level).toBe('L8')
    expect(queue[1]!.level).toBe('L9')
    expect(queue.some((t) => t.level === 'L7')).toBe(true)
    expect(queue.some((t) => t.level === 'L10')).toBe(true)
    expect(queue.some((t) => t.level === 'L12')).toBe(true)

    const tools = systemModeTools()
    expect(tools).toHaveLength(5)
    expect(tools.every((t) => t.cardPack === true)).toBe(true)
  })

  it('staggers per-card nextRunAt by 120-150m jitter and skips busy/deferred tasks without blocking', async () => {
    const full = buildDailySystemQueue('2026-12-02', [], [])
    const jitterTasks = full.filter((t) => t.cadence === '2h-jitter').slice(0, 2)
    const queue = [full[0]!, ...jitterTasks]
    let firstCalls = 0
    let seq = 0
    const rng = () => { seq += 0.35; return seq % 1 }
    const afterPass1 = await processQueueStep(queue, async (t) => {
      if (t.id === queue[0]!.id) {
        firstCalls++
        return firstCalls === 1 ? { status: 'deferred', reason: 'Busy' } : { status: 'done', response: 'OK' }
      }
      return { status: 'done', response: `Done ${t.level}` }
    }, new Date('2026-12-02T10:00:00Z'), rng)

    expect(afterPass1[0]!.status).toBe('deferred')
    expect(afterPass1[1]!.status).toBe('done')
    expect(afterPass1[2]!.status).toBe('done')
    expect(afterPass1[1]!.nextRunAt).not.toBe(afterPass1[2]!.nextRunAt)

    const afterPass2 = await processQueueStep(afterPass1, async () => ({ status: 'done', response: 'Retried OK' }), new Date('2026-12-02T10:03:00Z'), rng)
    expect(afterPass2[0]!.status).toBe('done')
  })

  it('reschedules a daily/startup-cadence task for the next day, not the 2h-2h30m jitter window used by cosmic-level tasks', async () => {
    const queue = buildDailySystemQueue('2026-12-02', [], [])
    const identityTask = queue.find((t) => t.level === 'L8')!
    expect(identityTask.cadence).toBe('startup')
    const cosmicTask = queue.find((t) => t.level === 'L2')!
    expect(cosmicTask.cadence).toBe('daily')

    const now = new Date('2026-12-02T10:00:00Z')
    const after = await processQueueStep([identityTask, cosmicTask], async () => ({ status: 'done', response: 'OK' }), now)

    for (const t of after) {
      const nextRun = Date.parse(t.nextRunAt!)
      expect(nextRun - now.getTime()).toBeGreaterThan(3 * 60 * 60_000) // well past the 2h-2h30m jitter ceiling
    }
  })

  it('runs Identity scan first on startup/wake, routes via Workspace, toggles tasks, and logs delta-only improvements', async () => {
    const dir = mkDir()
    const now = new Date('2026-12-02T14:00:00')
    const doc = createInitialMyGoalsDocument(2026, 'Runway')
    doc.versions[0]!.plan.months[11]!.weeks = [{
      week: 1, title: 'W1', startDate: '2026-12-01', endDate: '2026-12-07', target: 'Ship', deliverables: [], comments: [],
      days: [{ date: '2026-12-02', title: 'D2', objective: 'Ship', points: [{ id: 'p1', text: 'Task A', done: true }], resources: [], comments: [] }]
    }]

    const runEarthScan = vi.fn(async () => ({ ok: true, summary: 'Laptop clean' }))
    const svc = new SystemModeService({
      userData: dir,
      ownerId: 'ashutosh',
      getGoals: async () => doc,
      getWorkEvents: () => [],
      getCards: () => [{ cardId: 'world-jobs', level: 'L7', label: 'WorldEScrapers · Jobs' }],
      runEarthScan,
      runXomniTask: async (t) => `Xomni checked ${t.cardId}`,
      isBusy: () => ({ busy: false }),
      now: () => now
    })

    await svc.startupTick()
    expect(runEarthScan).toHaveBeenCalledTimes(1)
    const st1 = svc.getState('ashutosh')
    expect(st1.earthScan.routedToWorkspace).toBe(true)
    expect(st1.deltasByDate['2026-12-02']?.[0]?.summaryPoints[0]).toContain('Task A')
    expect(st1.queue.find((t) => t.cardId === 'world-jobs')?.response).toContain('Xomni checked world-jobs')

    const toggled = svc.setTaskEnabled('ashutosh', st1.queue[0]!.id, false)
    expect(toggled.queue[0]!.enabled).toBe(false)

    doc.versions[0]!.plan.months[11]!.weeks[0]!.days[0]!.points.push({ id: 'p2', text: 'Task B', done: true })
    const st2 = await svc.runDelta('ashutosh', 'wake')
    const latestPts = st2.deltasByDate['2026-12-02']?.[0]?.summaryPoints.join(' ') ?? ''
    expect(latestPts).toContain('Task B')
    expect(latestPts).not.toContain('Task A')
  })

  it('calls runDailyCardPlans once per day from startupTick, and again from wakeTick only on a new day', async () => {
    const dir = mkDir()
    let day = '2026-12-06T08:00:00'
    const runDailyCardPlans = vi.fn(async () => ['proj-demo'])
    const svc = new SystemModeService({
      userData: dir, ownerId: 'owner-1',
      getGoals: async () => createInitialMyGoalsDocument(2026, '', new Date().toISOString()),
      getWorkEvents: () => [], getCards: () => [],
      runEarthScan: async () => ({ ok: true, summary: 'ok' }),
      isBusy: () => ({ busy: false }),
      now: () => new Date(day),
      runDailyCardPlans
    })
    await svc.startupTick()
    expect(runDailyCardPlans).toHaveBeenCalledTimes(1)
    await svc.wakeTick() // same day
    expect(runDailyCardPlans).toHaveBeenCalledTimes(1)
    day = '2026-12-07T08:00:00'
    await svc.wakeTick() // new day
    expect(runDailyCardPlans).toHaveBeenCalledTimes(2)
  })

  it('SystemModeCardPlanGet IPC tool returns the card\'s today plan once DailyCardPlanner has written it', async () => {
    const dir = mkDir()
    const store = new (await import('../../src/main/people/my-goals-store')).MyGoalsStore(join(dir, 'card-goals.json'))
    await store.upsertDayResult('proj-demo', '2026-12-06', { status: 'pending', notes: [{ id: 'n1', at: new Date().toISOString(), author: 'x', text: '1. Fix the bug' }] }, 'test')
    const { getCardDailyPlan } = await import('../../src/main/system-mode')
    const plan = await getCardDailyPlan(dir, 'proj-demo', '2026-12-06')
    expect(plan?.summary).toContain('Fix the bug')
  })
})
