import { describe, expect, it, vi } from 'vitest'
import { detectAgentAction } from '../../../src/main/dashboard/agent-action-detector'
import { executeAgentAction } from '../../../src/main/dashboard/agent-action-engine'
import { snapToAllowedInterval } from '../../../src/shared/schedule-interval'
import type { DashboardProject } from '../../../src/shared/dashboard-contract'

const source = (id: string, platform: string, over: Record<string, unknown> = {}) => ({
  id, kind: 'browser', platform, workspaceId: `ws-${id}`, workspaceName: `${platform} ws`, profileId: 'pf', enabled: true, channels: [], ...over
})
function makeProject(sources = [source('s-slack', 'slack'), source('s-teams', 'teams'), source('s-wa', 'whatsapp')]): DashboardProject {
  return { id: 'p1', name: 'Card', clientName: 'C', profileId: 'pf', teamId: 'T1', appId: 'slack', tokenSource: 'manual', monitors: [], sources } as unknown as DashboardProject
}
function ctx(project: DashboardProject, withStore = true) {
  const upsertProject = vi.fn().mockResolvedValue(undefined)
  return { c: { projectId: project.id, project, ...(withStore ? { monitorStore: { upsertProject } } : {}) } as never, upsertProject }
}
const saved = (upsert: ReturnType<typeof vi.fn>) => (upsert.mock.calls[0][0] as { project: DashboardProject }).project.sources!

describe('snapToAllowedInterval', () => {
  it('snaps what the detector computes to the offered values and rejects the rest', () => {
    expect(snapToAllowedInterval(20 / 60)).toBe(0.333)
    expect(snapToAllowedInterval(5 / 60)).toBe(0.083)
    expect(snapToAllowedInterval(15)).toBe(15)
    expect(snapToAllowedInterval(60)).toBe(60)
    for (const v of [7, 12, 0, -1, NaN, 100]) expect(snapToAllowedInterval(v), String(v)).toBeNull()
  })
})

describe('agent "schedule every N" (F09)', () => {
  it('"every 20s" is understood end to end and applied to EVERY enabled source', async () => {
    const project = makeProject([...makeProject().sources!, source('s-off', 'slack', { enabled: false })] as never)
    const action = detectAgentAction('schedule scraping every 20s', project)!
    const { c, upsertProject } = ctx(project)
    const res = await executeAgentAction(action, c)
    expect(res).toMatchObject({ handled: true, ok: true, cardType: 'schedule_set' })
    const out = saved(upsertProject)
    for (const id of ['s-slack', 's-teams', 's-wa']) {
      expect(out.find((s) => s.id === id), id).toMatchObject({ scheduleEnabled: true, scheduleIntervalMinutes: 0.333, scheduleIntervalExplicit: true })
    }
    expect(out.find((s) => s.id === 's-off')?.scheduleIntervalMinutes).toBeUndefined() // disabled source untouched
    expect(res.replyMarkdown).toContain('20 seconds')
    for (const label of ['slack ws', 'teams ws', 'whatsapp ws']) expect(res.replyMarkdown).toContain(label)
    expect(res.replyMarkdown).not.toContain('s-off')
  })

  it('"every 15m" is saved as an explicit 15 minutes on all sources (so the scheduler honours it)', async () => {
    const project = makeProject()
    const { c, upsertProject } = ctx(project)
    const res = await executeAgentAction(detectAgentAction('schedule every 15m', project)!, c)
    expect(res.ok).toBe(true)
    expect(saved(upsertProject).map((s) => [s.scheduleIntervalMinutes, s.scheduleIntervalExplicit])).toEqual([[15, true], [15, true], [15, true]])
    expect(res.replyMarkdown).toContain('15 minutes')
  })

  it('an interval that is not offered is refused with the closest valid one, and nothing is saved', async () => {
    const project = makeProject()
    const { c, upsertProject } = ctx(project)
    const res = await executeAgentAction({ type: 'set_schedule', intervalMinutes: 7, enabled: true }, c)
    expect(res.ok).toBe(false)
    expect(res.replyMarkdown).toMatch(/every 5 minutes/)
    expect(res.replyMarkdown).toMatch(/3 seconds[\s\S]*1 hour/) // lists what is allowed
    expect(upsertProject).not.toHaveBeenCalled()
  })

  it('pausing turns the schedule off on every source and keeps the chosen interval', async () => {
    const project = makeProject([source('a', 'slack', { scheduleIntervalMinutes: 5 })] as never)
    const { c, upsertProject } = ctx(project)
    const res = await executeAgentAction({ type: 'set_schedule', intervalMinutes: 5, enabled: false }, c)
    expect(res.ok).toBe(true)
    expect(saved(upsertProject)[0]).toMatchObject({ scheduleEnabled: false, scheduleIntervalMinutes: 5 })
    expect(res.replyMarkdown).toMatch(/PAUSED/i)
  })

  it('a card without an enabled source says so and saves nothing', async () => {
    const project = makeProject([source('a', 'slack', { enabled: false })] as never)
    const { c, upsertProject } = ctx(project)
    const res = await executeAgentAction({ type: 'set_schedule', intervalMinutes: 5, enabled: true }, c)
    expect(res.ok).toBe(false)
    expect(res.replyMarkdown).toMatch(/no enabled source/i)
    expect(upsertProject).not.toHaveBeenCalled()
  })

  it('without a store it does NOT claim success', async () => {
    const { c } = ctx(makeProject(), false)
    const res = await executeAgentAction({ type: 'set_schedule', intervalMinutes: 5, enabled: true }, c)
    expect(res.ok).toBe(false)
    expect(res.replyMarkdown).not.toMatch(/Configured/)
  })

  it('a save error is reported, not hidden', async () => {
    const project = makeProject()
    const upsert = vi.fn().mockRejectedValue(new Error('disk full'))
    const res = await executeAgentAction({ type: 'set_schedule', intervalMinutes: 5, enabled: true }, { projectId: 'p1', project, monitorStore: { upsertProject: upsert } } as never)
    expect(res.ok).toBe(false)
    expect(res.replyMarkdown).toContain('disk full')
  })
})
