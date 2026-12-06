import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCardControl } from '../../src/main/card-control/registry'
import { CardActivityStore } from '../../src/main/card-activity/store'
import { setAppMemPalace } from '../../src/main/mempalace-bridge/ipc'
import { MirrorService } from '../../src/main/mirror'
import { MyGoalsStore } from '../../src/main/people/my-goals-store'
import { createEmptyYearPlan } from '../../src/shared/my-goals'
import { OWNER_ID } from '../../src/shared/scraper-control'

const state = vi.hoisted(() => ({
  goalsStore: null as MyGoalsStore | null,
  activityStore: null as CardActivityStore | null,
  registeredJobs: [] as unknown[]
}))

vi.mock('../../src/main/people', () => ({
  getMyGoalsStore: () => state.goalsStore,
  getPeopleStore: () => null
}))

vi.mock('../../src/main/card-activity', () => ({
  cardActivity: () => state.activityStore
}))

vi.mock('../../src/main/scraper-control', () => ({
  scraperControl: () => ({ everyone: () => ({}) })
}))

vi.mock('../../src/main/website-scrapers', () => ({
  websiteScrapers: () => ({
    registerGoalJob: (spec: unknown) => { state.registeredJobs.push(spec) }
  })
}))

vi.mock('../../src/main/knowledge', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  appKnowledge: () => null
}))

vi.mock('../../src/main/logging', () => ({
  log: {
    info: () => undefined,
    warn: () => undefined,
    getRecent: (q?: { projectId?: string }) =>
      q?.projectId === 'card-profilehome'
        ? [{ ts: new Date().toISOString(), level: 'error', message: 'Worker crashed', projectId: 'card-profilehome' }]
        : []
  }
}))

vi.mock('../../src/main/knowledge-desk', () => ({
  desk: () => ({ add: () => ({ ok: true }) })
}))

vi.mock('../../src/main/laptop/agent-bridge', () => ({
  askAgentEngine: async () => ''
}))

import { startSelfGrowingBoot } from '../../src/main/laptop/self-growing-boot'

const temps: string[] = []
const makeTemp = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'cosmic-boot-'))
  temps.push(d)
  return d
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  state.goalsStore = null
  state.activityStore = null
  state.registeredJobs = []
  setAppMemPalace(null)
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
})

describe('startSelfGrowingBoot', () => {
  it('gates goal sync & evening research on HardwareGuard, handles null MyGoalsStore, wires approvals/mempalace, and stops cleanly', async () => {
    vi.useFakeTimers()
    const eveningNow = new Date(2026, 11, 2, 22, 45, 0) // 22:45 local — past any 19:00-22:30 slot
    vi.setSystemTime(eveningNow)

    const dir = makeTemp()
    const mirror = new MirrorService({
      dir: join(dir, 'mirror'),
      events: () => [],
      work: () => [],
      people: () => [OWNER_ID]
    })

    const activity = new CardActivityStore(join(dir, 'activity'), { now: () => eveningNow.getTime() })
    activity.append([
      { t: eveningNow.getTime() - 1000, kind: 'error', cardId: 'card-profilehome', level: 'L11', detail: 'Timeout' },
      { t: eveningNow.getTime() - 1000, kind: 'click', cardId: 'earthly-identity', level: 'L8', detail: 'Should be skipped' },
      { t: eveningNow.getTime() - 1000, kind: 'log', cardId: '-', level: 'app', detail: 'Cap marker' }
    ])
    state.activityStore = activity

    const control = createCardControl([], () => undefined)
    let bgOk = false

    const handle = startSelfGrowingBoot(mirror, {
      mirrorDir: join(dir, 'mirror'),
      userData: dir,
      cardControl: control,
      guard: { backgroundOk: () => bgOk }
    })

    // 1. HardwareGuard busy + MyGoalsStore null -> nothing runs
    await vi.advanceTimersByTimeAsync(15_000)
    expect(state.registeredJobs).toHaveLength(0)

    // 2. Guard becomes ok, but MyGoalsStore is still null -> skips gracefully
    bgOk = true
    await vi.advanceTimersByTimeAsync(5 * 60_000)
    expect(state.registeredJobs).toHaveLength(0)

    // 3. Evening tick ran at 90s -> processed only L11 card-profilehome, proposed approval, saved to MemPalace
    expect(mirror.improvements(OWNER_ID).length).toBeGreaterThan(0)
    expect(control.approvals().pending.length).toBeGreaterThan(0)

    // 4. Populate MyGoalsStore -> next goal sync registers GoalScrapeSpec
    const goals = new MyGoalsStore(join(dir, 'my-goals.json'))
    const plan = createEmptyYearPlan(2026, 'Ship TypeScript security SaaS')
    plan.months[11]!.target = 'Reach $5,000/mo'
    await goals.savePlan(OWNER_ID, plan, OWNER_ID, 'init')
    state.goalsStore = goals

    await vi.advanceTimersByTimeAsync(5 * 60_000)
    expect(state.registeredJobs.length).toBeGreaterThanOrEqual(1)

    // 5. stop() clears all timers
    const jobsBeforeStop = state.registeredJobs.length
    handle.stop()
    await vi.advanceTimersByTimeAsync(10 * 60_000)
    expect(state.registeredJobs.length).toBe(jobsBeforeStop)
  })
})
