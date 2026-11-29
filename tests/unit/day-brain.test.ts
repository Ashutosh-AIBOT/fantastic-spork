import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DayBrain, type DayEngine } from '../../src/main/day-brain'

let clock = new Date(2026, 10, 29, 7, 0)
let dir = ''
const asks: Array<[DayEngine, string]> = []
const saved: Array<[string, string]> = []
let guard = { ok: true, why: '' }
let fail = false
const make = (): DayBrain => new DayBrain({ dir, now: () => clock, guard: () => guard, saveDigest: (d, t) => saved.push([d, t]), ask: async (e, m) => { asks.push([e, m]); if (fail) throw new Error('hermes is not running'); return m.startsWith('SYSTEM MODE') ? '**AI** famous repo today' : '**Goal** earn\n```json\n[{"title":"Check the repo","minutes":30,"priority":1}]\n```' } })
beforeEach(() => { clock = new Date(2026, 10, 29, 7, 0); dir = mkdtempSync(join(tmpdir(), 'daybrain-')); asks.length = 0; saved.length = 0; guard = { ok: true, why: '' }; fail = false })

describe('day brain: opt-in, once a day, drafts only', () => {
  it('is OFF by default and does nothing until switched on and the time has come', async () => {
    const b = make(); expect(b.state()).toMatchObject({ enabled: false, time: '08:00', maxRunsPerDay: 2, draft: null })
    await b.tick(); expect(asks).toEqual([])
    b.set({ enabled: true }); await b.tick(); expect(asks).toEqual([]) // 07:00 < 08:00
  })
  it('at the time it reads the news (digest) then drafts the plan; both are saved, nothing is scheduled; it does not run twice', async () => {
    const b = make(); b.set({ enabled: true, engine: 'agy' }); clock = new Date(2026, 10, 29, 8, 5)
    await b.tick()
    expect(asks.map(([e, m]) => [e, m.slice(0, 11)])).toEqual([['agy', 'SYSTEM MODE'], ['agy', 'GOALS MODE.']])
    expect(saved).toEqual([['2026-11-29', '**AI** famous repo today']])
    const s = b.state(); expect(s.runs).toBe(2); expect(s.draft).toMatchObject({ date: '2026-11-29', engine: 'agy', text: '**Goal** earn', tasks: [{ title: 'Check the repo', minutes: 30, priority: 1 }] })
    await b.tick(); expect(asks).toHaveLength(2)
  })
  it('a busy laptop (battery, CPU, memory) waits and says why; it runs when the laptop is fine', async () => {
    const b = make(); b.set({ enabled: true }); clock = new Date(2026, 10, 29, 9, 0); guard = { ok: false, why: 'on battery' }
    await b.tick(); expect(asks).toEqual([]); expect(b.state().waiting).toBe('on battery')
    guard = { ok: true, why: '' }; await b.tick(); expect(asks).toHaveLength(2); expect(b.state().waiting).toBeUndefined()
  })
  it('a failure is recorded, uses up the budget (no retry storm), and the next day starts fresh', async () => {
    const b = make(); b.set({ enabled: true }); clock = new Date(2026, 10, 29, 8, 30); fail = true
    await b.tick(); const s = b.state(); expect(s.lastError).toContain('hermes is not running'); expect(s.draft).toBeNull(); expect(s.runs).toBe(1)
    fail = false; await b.tick(); await b.tick(); expect(asks).toHaveLength(1) // no second try today: the budget is spent
    clock = new Date(2026, 10, 30, 8, 30); await b.tick(); expect(asks).toHaveLength(3); expect(b.state()).toMatchObject({ date: '2026-11-30', runs: 2 }); expect(b.state().lastError).toBeUndefined()
  })
  it('Run now ignores the time but not the budget; discard removes the draft; bad time and unknown agent are refused', async () => {
    const b = make(); expect((await b.runNow()).draft?.tasks).toHaveLength(1); expect(asks).toHaveLength(2)
    await expect(b.runNow()).rejects.toThrow(/budget of 2 agent runs/)
    expect(b.discard().draft).toBeNull()
    expect(() => b.set({ time: '8am' })).toThrow(/HH:MM/); expect(() => b.set({ engine: 'gpt' as never })).toThrow(/Unknown agent/)
  })
  it('settings survive a restart (a new instance reads the same file)', () => { make().set({ enabled: true, time: '06:45', engine: 'claude' }); expect(make().state()).toMatchObject({ enabled: true, time: '06:45', engine: 'claude' }) })
})
void vi
