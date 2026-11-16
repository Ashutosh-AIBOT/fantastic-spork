import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MonitorStore } from '../../../src/main/dashboard/monitor-store'
import { healLegacyInterval, markExplicitInterval, normalizeSource } from '../../../src/main/dashboard/source-normalize'
import type { ProjectSource } from '../../../src/shared/dashboard-contract'

const defaults = { allowDms: 'off', scheduleEnabled: true, intervalMinutes: 0.333, backfillHours: 6, catchUpCapDays: 7 } as never
const src = (over: Partial<ProjectSource> = {}): ProjectSource =>
  ({ id: 's1', kind: 'browser', platform: 'slack', workspaceId: 'T1', workspaceName: 'W', role: 'client', enabled: true, backfillDays: 7, channels: [], ...over }) as ProjectSource

describe('markExplicitInterval (F08)', () => {
  const norm = (o: Partial<ProjectSource>): ProjectSource => normalizeSource(src(o), defaults)

  it('a changed interval is an explicit choice', () => {
    const prev = norm({ scheduleIntervalMinutes: 0.333 })
    expect(markExplicitInterval(prev, norm({ scheduleIntervalMinutes: 15 })).scheduleIntervalExplicit).toBe(true)
  })

  it('saving a form WITHOUT changing the interval does not make it explicit (legacy 15 stays default)', () => {
    const prev = norm({ scheduleIntervalMinutes: 15 })
    expect(markExplicitInterval(prev, norm({ scheduleIntervalMinutes: 15 })).scheduleIntervalExplicit).toBeUndefined()
  })

  it('an explicit mark is never lost by a later save that does not carry it', () => {
    const prev = norm({ scheduleIntervalMinutes: 15, scheduleIntervalExplicit: true })
    expect(markExplicitInterval(prev, norm({ scheduleIntervalMinutes: 15 })).scheduleIntervalExplicit).toBe(true)
  })

  it('a new source (no previous) is not explicit unless it says so', () => {
    expect(markExplicitInterval(undefined, norm({ scheduleIntervalMinutes: 15 })).scheduleIntervalExplicit).toBeUndefined()
    expect(markExplicitInterval(undefined, norm({ scheduleIntervalMinutes: 15, scheduleIntervalExplicit: true })).scheduleIntervalExplicit).toBe(true)
  })

  it('normalizeSource still fills the card defaults', () => {
    expect(norm({})).toMatchObject({ scheduleEnabled: true, scheduleIntervalMinutes: 0.333, backfillHours: 6, allowDms: 'off', selectionMode: 'include' })
  })
})

describe('MonitorStore keeps the explicit interval end to end', () => {
  let dir: string
  let store: MonitorStore
  const vault = { encrypt: (p: string) => Buffer.from(p).toString('base64'), decrypt: (b: string) => Buffer.from(b, 'base64').toString('utf8') }

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'cosmic-explicit-'))
    store = new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault })
  })
  afterEach(async () => rm(dir, { recursive: true, force: true }))

  async function makeProject() {
    return store.upsertProject({
      project: { id: '', name: 'P', clientName: 'C', profileId: 'pf1', teamId: 'T1', appId: 'slack', tokenSource: 'manual', monitors: [], sources: [src({ scheduleIntervalMinutes: 0.333 })] }
    })
  }

  it('updateSource: choosing 15 minutes sticks and survives a restart; an unchanged later save keeps it', async () => {
    const p = await makeProject()
    await store.updateSource(p.id, 's1', { scheduleIntervalMinutes: 15 })
    let reread = (await new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault }).listProjects())[0].sources![0]
    expect(reread).toMatchObject({ scheduleIntervalMinutes: 15, scheduleIntervalExplicit: true })
    await store.updateSource(p.id, 's1', { scheduleIntervalMinutes: 15, backfillHours: 12 })
    reread = (await new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault }).listProjects())[0].sources![0]
    expect(reread).toMatchObject({ scheduleIntervalMinutes: 15, scheduleIntervalExplicit: true, backfillHours: 12 })
  })

  it('upsertProject (whole-card save from settings): a changed interval is marked, an unchanged one is not', async () => {
    const p = await makeProject()
    const changed = await store.upsertProject({ project: { ...p, sources: [{ ...p.sources![0], scheduleIntervalMinutes: 5 }] } })
    expect(changed.sources![0]).toMatchObject({ scheduleIntervalMinutes: 5, scheduleIntervalExplicit: true })
    const fresh = await makeProject()
    const same = await store.upsertProject({ project: { ...fresh, name: 'Renamed' } })
    expect(same.sources![0].scheduleIntervalExplicit).toBeUndefined()
  })

  it('a legacy unmarked 15 is presented as the interval that really runs, so screens tell the truth; choosing 15 then sticks', async () => {
    const p = await store.upsertProject({
      project: { id: '', name: 'P', clientName: 'C', profileId: 'pf1', teamId: 'T1', appId: 'slack', tokenSource: 'manual', monitors: [], sources: [src({ scheduleIntervalMinutes: 15, engineMode: 'direct_api' }), src({ id: 's2', platform: 'teams', engineMode: 'browser', scheduleIntervalMinutes: 15 }), src({ id: 's3', engineMode: 'browser', scheduleIntervalMinutes: 15 })] }
    })
    const read = (await new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault }).listProjects())[0].sources!
    expect(read.map((s) => s.scheduleIntervalMinutes)).toEqual([0.333, 0.5, 15]) // direct 20 s, teams 30 s, plain browser really is 15 min
    await store.updateSource(p.id, 's1', { scheduleIntervalMinutes: 15 }) // the owner now picks 15 minutes
    const after = (await new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault }).listProjects())[0].sources![0]
    expect(after).toMatchObject({ scheduleIntervalMinutes: 15, scheduleIntervalExplicit: true })
  })
})

describe('healLegacyInterval', () => {
  it('only touches an unmarked 15 on engines whose default differs; never an explicit choice', () => {
    const a = src({ scheduleIntervalMinutes: 15, engineMode: 'direct_api' }); healLegacyInterval(a)
    const b = src({ scheduleIntervalMinutes: 15, scheduleIntervalExplicit: true, engineMode: 'direct_api' }); healLegacyInterval(b)
    const c = src({ scheduleIntervalMinutes: 5, engineMode: 'direct_api' }); healLegacyInterval(c)
    expect([a.scheduleIntervalMinutes, b.scheduleIntervalMinutes, c.scheduleIntervalMinutes]).toEqual([0.333, 15, 5])
  })
})
