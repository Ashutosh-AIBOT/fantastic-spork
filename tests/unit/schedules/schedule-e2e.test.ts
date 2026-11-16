import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { detectAgentAction } from '../../../src/main/dashboard/agent-action-detector'
import { executeAgentAction } from '../../../src/main/dashboard/agent-action-engine'
import { MonitorStore } from '../../../src/main/dashboard/monitor-store'
import { DEFAULT_SCHEDULE_SETTINGS, type StoredSchedules } from '../../../src/main/dashboard/schedule-store'
import { DashboardScheduler } from '../../../src/main/dashboard/scheduler'
import type { DashboardSyncEngine } from '../../../src/main/dashboard/sync-engine'
import type { ProjectSource } from '../../../src/shared/dashboard-contract'

/**
 * F10: schedules end to end. Agent command or manual settings change -> real MonitorStore on disk ->
 * app restart (a new store on the same folder) -> the real scheduler on fake time -> scrapes happen at
 * the right times and show in the run list.
 */
const T0 = new Date(2026, 9, 25, 10, 0, 0, 0)
const MIN = 60_000
const vault = { encrypt: (p: string) => Buffer.from(p).toString('base64'), decrypt: (b: string) => Buffer.from(b, 'base64').toString('utf8') }

class Store {
  data: StoredSchedules = { settings: DEFAULT_SCHEDULE_SETTINGS, lastRunAt: { 'slack-sync': null, 'agent-analysis': null, 'daily-recheck': null }, runs: [] }
  async read() { return this.data }
  async update() { return this.data }
  async recordRun(run: { kind: 'slack-sync' | 'agent-analysis' | 'daily-recheck'; finishedAt: string }) {
    this.data = { ...this.data, runs: [run as never, ...this.data.runs], lastRunAt: { ...this.data.lastRunAt, [run.kind]: run.finishedAt } }
    return this.data
  }
  async recordSourceRun(id: string, at: string) { this.data = { ...this.data, sourceLastRunAt: { ...(this.data.sourceLastRunAt ?? {}), [id]: at } } }
  async pruneSourceRuns() {}
}

const src = (id: string, platform: string): ProjectSource =>
  ({ id, kind: 'browser', platform, workspaceId: `ws-${id}`, workspaceName: `${platform} ws`, profileId: 'pf', role: 'client', enabled: true, backfillDays: 7, engineMode: platform === 'slack' ? 'direct_api' : 'browser', channels: [] }) as unknown as ProjectSource

let dir: string
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'cosmic-sched-e2e-'))
})
afterEach(async () => {
  vi.useRealTimers()
  await rm(dir, { recursive: true, force: true })
})

async function seed(): Promise<string> {
  const store = new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault })
  const p = await store.upsertProject({
    project: { id: '', name: 'Card', clientName: 'C', profileId: 'pf', teamId: 'T1', appId: 'slack', tokenSource: 'manual', monitors: [], sources: [src('s-slack', 'slack'), src('s-teams', 'teams'), src('s-wa', 'whatsapp')] }
  })
  return p.id
}

/** A restarted app: a brand new store on the same folder feeds a real scheduler running on fake time. */
async function runScheduler(minutes: number) {
  const store = new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault })
  const projects = await store.listProjects() // read from disk by the "restarted" store, before fake time starts
  const calls: string[] = []
  const syncProjectSource = vi.fn(async (_p: string, sourceId: string) => {
    calls.push(sourceId)
    return { status: 'success' as const, runId: `r${calls.length}`, channelsRead: 1, newMessages: 0 }
  })
  const engine = { syncAll: vi.fn(async () => []), syncProjectSource, isSourceRunning: vi.fn(() => false) } as unknown as DashboardSyncEngine
  const sched = new Store()
  vi.useFakeTimers()
  vi.setSystemTime(T0)
  const scheduler = new DashboardScheduler(engine, sched as never, { now: () => Date.now(), listProjects: async () => projects })
  await scheduler.start()
  await vi.advanceTimersByTimeAsync(0)
  const initial = calls.length
  await vi.advanceTimersByTimeAsync(minutes * MIN)
  const state = await scheduler.getState()
  scheduler.stop()
  vi.useRealTimers()
  return { calls: calls.slice(initial), initial, runs: sched.data.runs, state }
}

describe('schedule set by telling the agent', () => {
  it('"schedule every 15m" -> saved -> survives a restart -> each source scrapes every 15 minutes and runs are listed', async () => {
    const id = await seed()
    const store = new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault })
    const project = (await store.listProjects()).find((p) => p.id === id)!
    const res = await executeAgentAction(detectAgentAction('schedule every 15m', project)!, { projectId: id, project, monitorStore: store } as never)
    expect(res).toMatchObject({ ok: true, cardType: 'schedule_set' })

    const { calls, initial, runs, state } = await runScheduler(30)
    expect(initial).toBe(3) // each source runs once right away
    for (const s of ['s-slack', 's-teams', 's-wa']) expect(calls.filter((c) => c === s), s).toHaveLength(2) // +15 and +30 min
    expect(state.sources?.map((s) => s.intervalMinutes)).toEqual([15, 15, 15])
    expect(runs.filter((r) => (r as { kind: string }).kind === 'slack-sync').length).toBeGreaterThanOrEqual(9) // the run list records every scrape
  })

  it('"schedule every 5m" (an interval older data already honoured) also runs on that cadence', async () => {
    const id = await seed()
    const store = new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault })
    const project = (await store.listProjects()).find((p) => p.id === id)!
    await executeAgentAction(detectAgentAction('schedule every 5m', project)!, { projectId: id, project, monitorStore: store } as never)
    const { calls } = await runScheduler(10)
    expect(calls.filter((c) => c === 's-slack')).toHaveLength(2)
  })

  it('pausing by agent stops every scrape', async () => {
    const id = await seed()
    const store = new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault })
    const project = (await store.listProjects()).find((p) => p.id === id)!
    await executeAgentAction({ type: 'set_schedule', intervalMinutes: 5, enabled: false }, { projectId: id, project, monitorStore: store } as never)
    const { calls, initial } = await runScheduler(30)
    expect(initial + calls.length).toBe(0)
  })
})

describe('schedule set manually in settings', () => {
  it('choosing 15 minutes for a source runs every 15 minutes; saving other fields later keeps it', async () => {
    const id = await seed()
    const store = new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault })
    await store.updateSource(id, 's-slack', { scheduleIntervalMinutes: 15 })
    await store.updateSource(id, 's-slack', { scheduleIntervalMinutes: 15, backfillHours: 12 }) // an unrelated later save
    const { calls, state } = await runScheduler(30)
    expect(calls.filter((c) => c === 's-slack')).toHaveLength(2)
    expect(state.sources?.find((s) => s.sourceId === 's-slack')?.intervalMinutes).toBe(15)
    // the sources nobody touched keep their fast engine defaults (30 s for teams/whatsapp)
    expect(calls.filter((c) => c === 's-teams').length).toBeGreaterThan(10)
  })

  it('turning the schedule off for one source only stops that source', async () => {
    const id = await seed()
    const store = new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault })
    await store.updateSource(id, 's-teams', { scheduleEnabled: false })
    const { calls } = await runScheduler(2)
    expect(calls.includes('s-teams')).toBe(false)
    expect(calls.includes('s-slack')).toBe(true)
  })
})
