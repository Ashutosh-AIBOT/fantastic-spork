import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { buildCardControl } from '../../src/main/card-control/build'
import type { ToolOutcome } from '../../src/main/card-control/types'
import { MyGoalsStore } from '../../src/main/people/my-goals-store'
import { fakeDeps } from './card-control/fakes'

const ASH = { personId: 'vp-person-ashutosh', caller: 'mcp:agy' }
const result = (o: ToolOutcome): unknown => {
  if (o.status !== 'done') throw new Error(`expected done, got ${JSON.stringify(o)}`)
  return o.result
}

const dirs: string[] = []
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
})

describe('MyGoalsStore, MCP tools & Stage 1 fields', () => {
  it('allows agents to update Stage 1 runway fields via set_profile_fields', async () => {
    const { deps } = fakeDeps()
    const c = buildCardControl(deps, () => undefined)
    const out = result(await c.call('set_profile_fields', {
      fields: { 'stage:1:target_monthly_amount': 6500, 'stage:1:runway_months_saved': 9 }
    }, ASH)) as { applied: unknown[]; rejected: unknown[] }
    expect(out.rejected).toEqual([])
    expect(out.applied).toHaveLength(2)
  })

  it('versions every single-day edit and keeps past daily results immutable when future plans change', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mygoals-'))
    dirs.push(dir)
    const store = new MyGoalsStore(join(dir, 'my-goals.json'))
    const { deps } = fakeDeps()
    deps.myGoals = {
      get: (id) => store.get(id),
      savePlan: (id, plan, author, note) => store.savePlan(id, plan, author, note),
      upsertDayResult: (id, date, patch, actor) => store.upsertDayResult(id, date, patch, actor)
    }
    const c = buildCardControl(deps, () => undefined)

    // v2: Set Year target + Day 2026-12-01 plan
    const v2 = result(await c.call('save_my_goals_plan', {
      changeNote: 'Initial Dec 1 plan',
      yearTarget: 'Build Top 1% safety fortress & $5k/mo runway',
      month: 12,
      monthTarget: 'Ship Cosmic Browser v2',
      week: 1,
      day: { date: '2026-12-01', title: 'Day 1 Execution', objective: 'Finish MyGoals', points: [{ id: 'p1', text: 'Ship backend', done: true }], resources: [], comments: [] }
    }, ASH)) as { currentVersion: number }
    expect(v2.currentVersion).toBe(2)

    // Log Dec 1 execution result
    const logged = result(await c.call('log_my_goals_day_result', {
      date: '2026-12-01',
      status: 'exceeded',
      actualDonePoints: ['Shipped backend'],
      extraWorkDone: ['Added full test suite'],
      hoursSpent: 6,
      score: 95,
      note: 'Verified by agent'
    }, ASH)) as { status: string; planVersionAtTime: number; extraWorkDone: string[] }
    expect(logged).toMatchObject({ status: 'exceeded', planVersionAtTime: 2, extraWorkDone: ['Added full test suite'] })

    // v3: Edit single future day (2026-12-02) -> creates v3, Dec 1 result MUST remain untouched
    const v3 = result(await c.call('save_my_goals_plan', {
      changeNote: 'Added Dec 2 plan',
      month: 12,
      week: 1,
      day: { date: '2026-12-02', title: 'Day 2', objective: 'DSA + System Design', points: [], resources: [], comments: [] }
    }, ASH)) as { currentVersion: number }
    expect(v3.currentVersion).toBe(3)

    const versions = result(await c.call('list_my_goals_versions', {}, ASH)) as { currentVersion: number; versions: Array<{ version: number; changeNote: string }> }
    expect(versions.currentVersion).toBe(3)
    expect(versions.versions.map((v) => v.version)).toEqual([1, 2, 3])

    const dec1 = result(await c.call('get_my_goals', { date: '2026-12-01' }, ASH)) as { dayResult: { status: string; planVersionAtTime: number; extraWorkDone: string[] } }
    expect(dec1.dayResult).toMatchObject({ status: 'exceeded', planVersionAtTime: 2, extraWorkDone: ['Added full test suite'] })
  })
})
