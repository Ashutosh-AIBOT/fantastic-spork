import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DashboardProject } from '../../../src/shared/dashboard-contract'
import { DEFAULT_SCHEDULE_SETTINGS, type StoredSchedules } from '../../../src/main/dashboard/schedule-store'
import { DashboardScheduler } from '../../../src/main/dashboard/scheduler'
import type { DashboardSyncEngine } from '../../../src/main/dashboard/sync-engine'

const T0 = new Date(2026, 9, 25, 10, 0, 0, 0)
const MINUTE = 60_000

class Store {
  data: StoredSchedules = {
    settings: DEFAULT_SCHEDULE_SETTINGS,
    lastRunAt: { 'slack-sync': null, 'agent-analysis': null, 'daily-recheck': null },
    runs: []
  }
  async read() { return this.data }
  async update() { return this.data }
  async recordRun(run: { kind: 'slack-sync' | 'agent-analysis' | 'daily-recheck'; finishedAt: string }) {
    this.data = { ...this.data, runs: [run as never, ...this.data.runs], lastRunAt: { ...this.data.lastRunAt, [run.kind]: run.finishedAt } }
    return this.data
  }
  async recordSourceRun(id: string, at: string) { this.data = { ...this.data, sourceLastRunAt: { ...(this.data.sourceLastRunAt ?? {}), [id]: at } } }
  async pruneSourceRuns() {}
}

/** Scrapes performed in `minutes` of fake time for one source, after the first immediate run. */
async function scrapesIn(minutes: number, source: Record<string, unknown>): Promise<{ calls: number; state: Awaited<ReturnType<DashboardScheduler['getState']>> }> {
  const project = {
    id: 'p1', name: 'P', sources: [{ id: 's1', kind: 'browser', workspaceId: 'T1', workspaceName: 'W', profileId: 'pf', enabled: true, scheduleEnabled: true, channels: [], ...source }]
  } as unknown as DashboardProject
  const syncProjectSource = vi.fn(async () => ({ status: 'success' as const, runId: 'r', channelsRead: 1, newMessages: 0 }))
  const engine = { syncAll: vi.fn(async () => []), syncProjectSource, isSourceRunning: vi.fn(() => false) } as unknown as DashboardSyncEngine
  const scheduler = new DashboardScheduler(engine, new Store() as never, { now: () => Date.now(), listProjects: async () => [project] })
  await scheduler.start()
  await vi.advanceTimersByTimeAsync(0)
  const first = syncProjectSource.mock.calls.length
  await vi.advanceTimersByTimeAsync(minutes * MINUTE)
  const state = await scheduler.getState()
  scheduler.stop()
  return { calls: syncProjectSource.mock.calls.length - first, state }
}

describe('scheduler honours the chosen interval (F08)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(T0)
  })
  afterEach(() => vi.useRealTimers())

  it('an explicit 15 minutes on the direct API scrapes ~every 15 min, not every 20 s (the bug)', async () => {
    const { calls, state } = await scrapesIn(30, { engineMode: 'direct_api', platform: 'slack', scheduleIntervalMinutes: 15, scheduleIntervalExplicit: true })
    expect(calls).toBe(2) // at +15 and +30 minutes
    expect(state.sources?.[0].intervalMinutes).toBe(15)
  })

  it('an explicit 15 minutes on Teams (browser) is also honoured', async () => {
    const { calls } = await scrapesIn(30, { engineMode: 'browser', platform: 'teams', scheduleIntervalMinutes: 15, scheduleIntervalExplicit: true })
    expect(calls).toBe(2)
  })

  it('old data that stores 15 without the mark keeps polling at the engine default (unchanged behaviour)', async () => {
    const { calls, state } = await scrapesIn(2, { engineMode: 'direct_api', platform: 'slack', scheduleIntervalMinutes: 15 })
    expect(calls).toBeGreaterThanOrEqual(5) // every ~20 s
    expect(state.sources?.[0].intervalMinutes).toBe(0.333)
  })

  it('other intervals (5 minutes) run exactly as before', async () => {
    const { calls } = await scrapesIn(10, { engineMode: 'direct_api', platform: 'slack', scheduleIntervalMinutes: 5 })
    expect(calls).toBe(2)
  })

  it('the schedule page shows the interval that really runs (display and behaviour agree)', async () => {
    const { state } = await scrapesIn(0, { engineMode: 'browser', platform: 'whatsapp', scheduleIntervalMinutes: 15 })
    expect(state.sources?.[0].intervalMinutes).toBe(0.5)
  })

  it('a paused schedule never scrapes', async () => {
    const { calls } = await scrapesIn(30, { engineMode: 'direct_api', platform: 'slack', scheduleEnabled: false, scheduleIntervalMinutes: 5 })
    expect(calls).toBe(0)
  })
})
