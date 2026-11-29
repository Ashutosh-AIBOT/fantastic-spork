import { describe, expect, it } from 'vitest'
import { analyseDay, gapsOf, periodSummary } from '../../src/renderer/src/lib/analysis/day-analysis'
import type { DayStats } from '../../src/renderer/src/lib/metrics/xomni-metrics'

const day = (o: Partial<DayStats> = {}): DayStats => ({ day: '2026-11-29', turns: 0, ok: 0, failed: 0, empty: 0, avgSec: 0, chars: 0, byEngine: {}, byMode: {}, ...o })

describe('day analysis and the plan for tomorrow (F2, F3)', () => {
  it('says only what the numbers show, with one concrete fix each', () => {
    const r = analyseDay({ today: day({ turns: 10, ok: 5, failed: 3, empty: 2, avgSec: 30, byEngine: { agy: 7, hermes: 3 } }), yesterday: day({ turns: 10, ok: 9 }), gaps: [10, 90], tasksToday: 3 })
    expect(r.findings.join(' ')).toMatch(/10 question\(s\): 50% answered, 3 failed, 2 empty, 30 s/)
    expect(r.findings.join(' ')).toMatch(/fell from 90% to 50%/); expect(r.findings.join(' ')).toMatch(/1 gap\(s\) over 45 min/)
    expect(r.improvements.join(' ')).toMatch(/Empty answers/); expect(r.improvements.join(' ')).toMatch(/used most today was agy/)
    expect(r.improvements.join(' ')).toMatch(/Slow answers/); expect(r.improvements.join(' ')).toMatch(/10-minute gaps/)
    expect(r.score).toBe(40)
  })
  it('a quiet, healthy day needs no fixes; a day with no plan says so', () => {
    expect(analyseDay({ today: day({ turns: 4, ok: 4, avgSec: 5 }), gaps: [10], tasksToday: 2 }).improvements).toEqual(["Nothing to fix from today's numbers; keep the same plan."])
    const r = analyseDay({ today: day(), gaps: [], tasksToday: 0 })
    expect(r.findings).toContain('No tasks were scheduled today.'); expect(r.improvements[0]).toMatch(/Goals mode/); expect(r.score).toBeNull()
  })
  it('gapsOf: free minutes between neighbouring tasks', () => { expect(gapsOf([{ start: '11:00', minutes: 30 }, { start: '09:00', minutes: 60 }, { start: '12:00' }])).toEqual([60, 30]) })
  it('periodSummary: planned vs fired once-schedules and Xomni turns inside the period', () => {
    const sch = [{ cadence: { type: 'once', at: '2026-11-25T10:00' }, lastFiredAt: '2026-11-25T10:00:01Z' }, { cadence: { type: 'once', at: '2026-11-26T10:00' }, lastFiredAt: null }, { cadence: { type: 'once', at: '2026-12-02T10:00' } }, { cadence: { type: 'daily' } }]
    const p = periodSummary('This week', new Date(2026, 10, 23), new Date(2026, 10, 30), sch, [day({ day: '2026-11-25', turns: 4, ok: 3 }), day({ day: '2026-11-29', turns: 2, ok: 2 }), day({ day: '2026-12-01', turns: 9, ok: 9 })])
    expect(p).toEqual({ label: 'This week', planned: 2, fired: 1, turns: 6, answered: 5 })
  })
})
