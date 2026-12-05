import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { DayBrain, type DayBrainDeps } from '../../src/main/day-brain'
import type { WorkEvent } from '../../src/shared/report-centre'

const PLAN = 'New plan\n```json\n[{"title":"Handle the deadline","minutes":45,"priority":1}]\n```'
let clock = new Date(2026, 10, 29, 8, 5); let critical = 0; let work: WorkEvent[] = []; const asks: string[] = []; const lines: Array<Record<string, unknown>> = []; let guard = { ok: true, why: '' }
const task = (taskId: string, status: WorkEvent['status']): WorkEvent => ({ id: taskId + status, t: clock.getTime(), cardId: 'app', kind: 'task', title: `Task ${taskId}`, taskId, status, source: 'day-brain' })
function make(): DayBrain {
  const deps: Omit<DayBrainDeps, 'dir'> & { dir: string } = { dir: mkdtempSync(join(tmpdir(), 'replan-')), now: () => clock, guard: () => guard, saveDigest: () => undefined, ask: async (_e, m) => { asks.push(m); return m.startsWith('SYSTEM MODE') ? 'digest' : PLAN },
    work: () => work, criticalSince: () => critical, record: (e) => { lines.push(e) } }
  return new DayBrain(deps)
}
beforeEach(() => { clock = new Date(2026, 10, 29, 8, 5); critical = 0; work = []; asks.length = 0; lines.length = 0; guard = { ok: true, why: '' } })
const morning = async (b: DayBrain): Promise<void> => { b.set({ enabled: true }); await b.tick(); asks.length = 0; lines.length = 0 }

describe('day brain: the reviews at 12:00, 15:00 and 18:00 (B-10)', () => {
  it('nothing important changed: no agent call', async () => {
    const b = make(); await morning(b); clock = new Date(2026, 10, 29, 12, 5); await b.tick(); expect(asks).toEqual([]); expect(b.state().proposal).toBeNull()
  })
  it('a critical item arrived: one PROPOSED plan with the reason; the morning plan is untouched and nothing is scheduled', async () => {
    const b = make(); await morning(b); const before = b.state().draft; critical = 1; clock = new Date(2026, 10, 29, 12, 5); await b.tick()
    expect(asks).toHaveLength(1); const p = b.state().proposal!; expect(p.reason).toMatch(/critical/i); expect(p.tasks[0]).toMatchObject({ title: 'Handle the deadline' }); expect(b.state().draft).toEqual(before)
    expect(lines.some((l) => l.kind === 'plan' && /proposed/i.test(String(l.title)))).toBe(true); expect(lines.some((l) => l.kind === 'task')).toBe(false) // no task is created by a proposal
  })
  it('two missed tasks also propose; one missed does not; each review time runs once', async () => {
    const b = make(); await morning(b); work = [task('a', 'missed')]; clock = new Date(2026, 10, 29, 12, 5); await b.tick(); expect(asks).toEqual([])
    work = [task('a', 'missed'), task('b', 'missed')]; clock = new Date(2026, 10, 29, 15, 5); await b.tick(); expect(asks).toHaveLength(1); expect(b.state().proposal!.reason).toMatch(/2 tasks missed/); await b.tick(); expect(asks).toHaveLength(1)
  })
  it('a busy laptop or no morning plan: no review call', async () => {
    const b = make(); critical = 1; clock = new Date(2026, 10, 29, 12, 5); await b.tick(); expect(asks).toEqual([]) // the day brain is off / no draft
    const c = make(); await morning(c); guard = { ok: false, why: 'on battery' }; clock = new Date(2026, 10, 29, 15, 5); await c.tick(); expect(asks).toEqual([])
  })
  it('only a click turns the proposal into the plan; dismissing drops it', async () => {
    const b = make(); await morning(b); critical = 1; clock = new Date(2026, 10, 29, 12, 5); await b.tick()
    const s = b.acceptProposal(); expect(s.draft!.tasks[0]).toMatchObject({ title: 'Handle the deadline' }); expect(s.proposal).toBeNull()
    critical = 2; clock = new Date(2026, 10, 29, 15, 5); await b.tick(); expect(b.state().proposal).not.toBeNull(); expect(b.dismissProposal().proposal).toBeNull()
  })
  it('cancel today marks every open task missed with a note, and drops the draft and the proposal', async () => {
    const b = make(); await morning(b); work = [task('a', 'open'), task('b', 'done'), task('c', 'open')]; const s = b.cancelToday()
    expect(lines.filter((l) => l.kind === 'task').map((l) => [l.taskId, l.status])).toEqual([['a', 'missed'], ['c', 'missed']]); expect(JSON.stringify(lines[0])).toMatch(/Cancelled/); expect(s.draft).toBeNull(); expect(s.proposal).toBeNull()
  })
})
