import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DashboardDeltaStore } from '../../src/main/dashboard/delta-store'
import { DashboardSyncEngine } from '../../src/main/dashboard/sync-engine'
import { MonitorStore } from '../../src/main/dashboard/monitor-store'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

const vault = { encrypt: (p: string) => Buffer.from(p).toString('base64'), decrypt: (b: string) => Buffer.from(b, 'base64').toString('utf8') }
const dirs: string[] = []
afterEach(async () => { await Promise.all(dirs.map((d) => rm(d, { recursive: true }).catch(() => {}))); dirs.length = 0 })
const card = (id: string, extra: Partial<DashboardProject> = {}): DashboardProject => ({ id, name: `Card ${id}`, clientName: 'Bob', profileId: 'pf', teamId: 'T1', appId: 'slack', tokenSource: 'oauth', monitors: [{ channelId: 'C1', channelName: 'dev' }], createdAt: new Date().toISOString(), ...extra })

describe('the sync engine and the system cards', () => {
  it('syncs the owner\'s cards only: a system card is never synced, never logs a failure, and still has a plain snapshot', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'dash-system-')); dirs.push(dir)
    const monitors = new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault }); const delta = new DashboardDeltaStore({ rootDir: dir })
    await monitors.upsertProject({ project: card('mine') }); await monitors.upsertProject({ project: card('sys-001-news', { system: true }) })
    const fetchHistory = vi.fn(async () => ({ messages: [{ ts: '100.0', user: 'U1', text: 'hi' }], hasMore: false })); const lines: string[] = []
    const engine = new DashboardSyncEngine({ monitorStore: monitors, deltaStore: delta, oauthTokenProvider: { tryGet: async () => 'xoxp-1' }, pollerFactory: () => ({ fetchHistory }), log: (m: string) => lines.push(m) } as never)
    const all = await engine.syncAll()
    expect(all.map((s) => s.project.id)).toEqual(['mine']); expect(fetchHistory).toHaveBeenCalledTimes(1); expect(await engine.syncProject('sys-001-news')).toBeNull()
    expect(lines.filter((l) => /sys-001|Card sys/.test(l))).toEqual([])
    const snaps = await engine.buildSnapshot(); expect(snaps.map((s) => s.project.id).sort()).toEqual(['mine', 'sys-001-news'])
    expect(snaps.find((s) => s.project.id === 'sys-001-news')).toBeTruthy()
  })
})
