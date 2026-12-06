import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { WorkJournal } from '../../src/main/report-centre/journal'
import { reportTools } from '../../src/main/card-control/tools/report'
import { cleanWorkEvent, goalProgress, localDay, rollupDay } from '../../src/shared/report-centre'
import { stageKey } from '../../src/shared/profile-schema'

// report_work_day/report_task_update default to localDay(Date.now()), so T0 must be "today", not a hardcoded date.
const T0 = new Date(new Date().setHours(9, 0, 0, 0)).getTime()
const mk = (now = T0) => new WorkJournal(mkdtempSync(join(tmpdir(), 'wj-')), () => now)

describe('work journal', () => {
  it('refuses events that are not valid and says why', () => {
    expect(cleanWorkEvent({ kind: 'nope', title: 'x' }, T0, { cardId: 'c', source: 's' })).toMatchObject({ ok: false })
    expect(cleanWorkEvent({ kind: 'note', title: '  ' }, T0, { cardId: 'c', source: 's' })).toMatchObject({ ok: false })
  })
  it('keeps a day, newest first, and a task takes its last status', () => {
    let now = T0; const j = new WorkJournal(mkdtempSync(join(tmpdir(), 'wj-')), () => now)
    j.record({ kind: 'task', title: 'Read news', taskId: 'a' }, 'day-brain'); now += 60_000
    j.record({ kind: 'task', title: 'Read news', taskId: 'a', status: 'done' }, 'hermes'); now += 60_000
    j.record({ kind: 'task', title: 'Clean cache', taskId: 'b' }, 'day-brain'); now += 60_000
    j.record({ kind: 'scrape', title: '12 job pages' }, 'hermes')
    const v = rollupDay(localDay(T0), j.readDay(localDay(T0)))
    expect(v.tasks.map((t) => [t.taskId, t.status])).toEqual([['a', 'done'], ['b', 'open']])
    expect([v.done, v.open, v.counts.scrape]).toEqual([1, 1, 1])
    expect(v.events[0]?.kind).toBe('scrape')
  })
  it('does not lose the good lines when one line is torn', () => {
    const j = mk(); j.record({ kind: 'note', title: 'a' })
    const f = join((j as unknown as { dir: string }).dir, `${localDay(T0)}.jsonl`)
    writeFileSync(f, `${readFileSync(f, 'utf8')}{"kind":"no`)
    expect(j.readDay(localDay(T0))).toHaveLength(1)
  })
  it('lists days newest first and keeps other days apart', () => {
    let now = T0; const j = new WorkJournal(mkdtempSync(join(tmpdir(), 'wj-')), () => now)
    j.record({ kind: 'note', title: 'old' }); now += 86_400_000; j.record({ kind: 'note', title: 'new' })
    expect(j.listDays()).toEqual([localDay(T0 + 86_400_000), localDay(T0)])
    expect(j.readDay(localDay(T0)).map((e) => e.title)).toEqual(['old'])
  })
  it('drops days older than 90 and keeps a one-line summary', () => {
    let now = T0 - 100 * 86_400_000; const j = new WorkJournal(mkdtempSync(join(tmpdir(), 'wj-')), () => now)
    j.record({ kind: 'task', title: 'x', status: 'done' }); now = T0
    expect(j.prune()).toBe(1)
    expect(j.listDays()).toEqual([])
  })
})

describe('goal progress', () => {
  it('turns stage statuses into percent and lists goal changes', () => {
    const v = { [stageKey(1, 'Target')]: '$5,000/mo', [stageKey(1, 'Status')]: 'Done', [stageKey(2, 'Status')]: 'On track' }
    const g = goalProgress(v, 'vp-person-ashutosh', [{ id: '1', t: 5, cardId: 'c', kind: 'goal', title: 'Stage 2 target set', status: 'info', source: 'hermes' }, { id: '2', t: 6, cardId: 'c', kind: 'note', title: 'x', status: 'info', source: 's' }])
    expect(g.stages.map((s) => s.pct)).toEqual([100, 50, 0, 0, 0])
    expect(g.overallPct).toBe(30)
    expect(g.stages[0]?.target).toBe('$5,000/mo')
    expect(g.changes.map((c) => c.title)).toEqual(['Stage 2 target set'])
  })
})

describe('report MCP tools', () => {
  const j = mk()
  const d = { people: { get: async () => ({ values: { [stageKey(1, 'Status')]: 'On track' } }) }, report: { record: (e: unknown, s: string) => j.record(e, s), day: (x: string) => j.readDay(x), days: () => j.listDays(), recent: (n: number) => j.recent(n) } } as never
  const tools = Object.fromEntries(reportTools(d).map((t) => [t.name, t]))
  const ctx = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes' }
  it('log a task, mark it done, read the day', async () => {
    await tools.report_work_log!.run({ kind: 'task', title: 'Plan the day', taskId: 'p1' }, ctx)
    await tools.report_task_update!.run({ taskId: 'p1', status: 'done', note: 'ok' }, ctx)
    const day = await tools.report_work_day!.run({}, ctx) as { tasks: Array<{ status: string; source: string }> }
    expect(day.tasks).toEqual([expect.objectContaining({ status: 'done', source: 'hermes' })])
  })
  it('says so for a task that is not there, and reads the goals', async () => {
    await expect(tools.report_task_update!.run({ taskId: 'zzz', status: 'done' }, ctx)).rejects.toThrow(/No task/)
    expect(((await tools.report_goals_progress!.run({}, ctx)) as { stages: Array<{ pct: number }> }).stages[0]?.pct).toBe(50)
  })
  it('write tools are write tier, reads are read tier', () => {
    expect(tools.report_work_log!.tier).toBe('write'); expect(tools.report_work_day!.tier).toBe('read')
  })
})

describe('marking a task by hand (B-09)', () => {
  it('writes a journal line from the owner; the page shows the last status; unknown tasks and statuses are refused', async () => {
    const { markTask } = await import('../../src/main/report-centre/tasks')
    const j = new WorkJournal(mkdtempSync(join(tmpdir(), 'mark-'))); const t = Date.now()
    j.record({ kind: 'task', title: 'Clean caches', taskId: 'b', status: 'open', goalKey: 'stage-1', cardId: 'c', t }, 'hermes')
    expect(markTask(j, { taskId: 'b', status: 'done', note: 'did it' })).toMatchObject({ ok: true, event: { source: 'owner', status: 'done', goalKey: 'stage-1' } })
    const v = rollupDay(localDay(t), j.readDay(localDay(t))); expect(v.tasks[0]).toMatchObject({ status: 'done', source: 'owner', goalKey: 'stage-1', detail: 'did it' })
    expect(markTask(j, { taskId: 'zzz', status: 'done' })).toMatchObject({ ok: false }); expect(markTask(j, { taskId: 'b', status: 'finished' })).toMatchObject({ ok: false })
  })
})
