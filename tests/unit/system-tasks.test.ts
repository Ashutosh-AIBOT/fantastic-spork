import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { WorkJournal } from '../../src/main/report-centre/journal'
import { SystemTasks } from '../../src/main/report-centre/system-tasks'
import { localDay, rollupDay } from '../../src/shared/report-centre'

const at = (h: number, m = 0): number => new Date(2026, 10, 29, h, m).getTime()
function mk(now: { t: number }, over: Partial<{ sync: string | null }> = {}) {
  const j = new WorkJournal(mkdtempSync(join(tmpdir(), 'systasks-')), () => now.t)
  const s = new SystemTasks({ journal: j, times: () => ({ learning: ['07:30', '11:30'], mirror: '23:30', sync: over.sync === undefined ? '08:00' : over.sync, summary: '23:50' }), now: () => now.t })
  const view = () => rollupDay(localDay(now.t), j.readDay(localDay(now.t)))
  return { j, s, view }
}

describe('the morning schedule has the system steps (B-08)', () => {
  it('adds one open task per learning time, the Mirror, the sync and the summary, with their real times, once a day', () => {
    const now = { t: at(6) }; const { s, view } = mk(now); s.tick(); s.tick()
    const t = view().tasks; expect(t.map((x) => x.taskId).sort()).toEqual(['sys-learning-07:30', 'sys-learning-11:30', 'sys-mirror-23:30', 'sys-summary-23:50', 'sys-sync-08:00'])
    expect(t.every((x) => x.status === 'open' && x.source === 'system')).toBe(true); expect(t.find((x) => x.taskId === 'sys-mirror-23:30')!.title).toBe('Orbit Mirror analyses the day (23:30)')
  })
  it('a finished job marks its task done; one that did not run is open, then missed after its window', () => {
    const now = { t: at(6) }; const { s, j, view } = mk(now); s.tick()
    now.t = at(7, 40); j.record({ kind: 'note', title: 'Learning 07:31: read 40 items, kept 3', source: 'knowledge-desk' }, 'knowledge-desk'); s.tick()
    expect(view().tasks.find((x) => x.taskId === 'sys-learning-07:30')!.status).toBe('done'); expect(view().tasks.find((x) => x.taskId === 'sys-learning-11:30')!.status).toBe('open')
    now.t = at(12, 0); s.tick(); expect(view().tasks.find((x) => x.taskId === 'sys-learning-11:30')!.status).toBe('open') // still inside its 2 hours
    now.t = at(13, 45); s.tick(); expect(view().tasks.find((x) => x.taskId === 'sys-learning-11:30')!.status).toBe('missed')
  })
  it('a sync that is off has no task; a task is not rewritten when nothing changed', () => {
    const now = { t: at(6) }; const { s, j, view } = mk(now, { sync: null }); s.tick(); expect(view().tasks.some((x) => x.taskId.startsWith('sys-sync'))).toBe(false)
    const n = j.readDay(localDay(now.t)).length; s.tick(); s.tick(); expect(j.readDay(localDay(now.t))).toHaveLength(n)
  })
  it('the owner\'s own mark is never overwritten by the system', () => {
    const now = { t: at(6) }; const { s, j, view } = mk(now); s.tick()
    j.record({ kind: 'task', title: 'x', taskId: 'sys-mirror-23:30', status: 'done', cardId: 'app' }, 'owner'); now.t = at(23, 45); s.tick()
    expect(view().tasks.find((x) => x.taskId === 'sys-mirror-23:30')).toMatchObject({ status: 'done', source: 'owner' })
  })
})
