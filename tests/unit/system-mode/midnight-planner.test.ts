import { describe, expect, it, vi } from 'vitest'
import { ensureMidnightDailyPlan } from '../../../src/main/system-mode/midnight-planner'
import { createInitialMyGoalsDocument, upsertDayResultInDoc, type DayExecutionResult, type GoalComment } from '../../../src/shared/my-goals'

describe('ensureMidnightDailyPlan', () => {
  it('automatically generates today plan on 12:00 AM rollover and is idempotent', async () => {
    let doc = createInitialMyGoalsDocument(2026, 'Secure $5k/mo runway')
    let savedNotes: GoalComment[] = []
    const saveDayResult = vi.fn(async (_p: string, date: string, patch: Partial<Omit<DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>>, actor: string) => {
      savedNotes = patch.notes ?? []
      doc = upsertDayResultInDoc(doc, date, patch, actor)
      return doc
    })
    const recordJournal = vi.fn()

    const onRolloverSummary = vi.fn()
    doc = upsertDayResultInDoc(doc, '2026-12-02', { status: 'pending', actualDonePoints: ['Shipped feature', '[AI] Fixed unit tests'], notes: [{ id: 'y1', at: '2026-12-02T00:00:00Z', author: 'system', text: 'Plan' }, { id: 'y2', at: '2026-12-02T00:00:00Z', author: 'system', text: '1. Ship' }, { id: 'y3', at: '2026-12-02T00:00:00Z', author: 'system', text: '2. Test' }, { id: 'y4', at: '2026-12-02T00:00:00Z', author: 'system', text: '3. Deploy' }] }, 'user')

    const first = await ensureMidnightDailyPlan({
      personId: 'vp-person-ashutosh',
      today: '2026-12-03',
      getGoals: async () => doc,
      saveDayResult,
      recordJournal,
      onRolloverSummary
    })
    expect(first).toBe(true)
    expect(saveDayResult).toHaveBeenCalledTimes(2)
    expect(doc.resultsByDate?.['2026-12-02']?.status).toBe('partial')
    expect(savedNotes.length).toBeGreaterThanOrEqual(5)
    expect(recordJournal).toHaveBeenCalledTimes(1)
    expect(onRolloverSummary).toHaveBeenCalledWith(expect.objectContaining({
      today: '2026-12-03',
      yesterday: '2026-12-02',
      yesterdayStatus: 'partial',
      humanDoneCount: 1,
      aiDoneCount: 1
    }))

    const second = await ensureMidnightDailyPlan({
      personId: 'vp-person-ashutosh',
      today: '2026-12-03',
      getGoals: async () => doc,
      saveDayResult,
      recordJournal,
      onRolloverSummary
    })
    expect(second).toBe(false)
    expect(saveDayResult).toHaveBeenCalledTimes(2)
  })

  it('uses generatePlan tasks and appends scopeContext as a note when both are provided', async () => {
    const doc = createInitialMyGoalsDocument(2026, '', new Date().toISOString())
    const saved: Array<{ personId: string; date: string; patch: unknown }> = []
    const ok = await ensureMidnightDailyPlan({
      personId: 'proj-demo',
      today: '2026-12-06',
      getGoals: async () => doc,
      saveDayResult: async (personId, date, patch) => { saved.push({ personId, date, patch }); return doc },
      scopeContext: 'Scope: freelance coding project for client X.',
      generatePlan: async () => ({ summary: 'Yesterday: shipped the login form.', tasks: ['Fix the signup bug', 'Reply to client email'] })
    })
    expect(ok).toBe(true)
    const notes = (saved[0]!.patch as { notes: Array<{ text: string }> }).notes
    expect(notes.some((n) => n.text.includes('Scope: freelance coding project for client X.'))).toBe(true)
    expect(notes.some((n) => n.text.includes('Yesterday: shipped the login form.'))).toBe(true)
    expect(notes.some((n) => n.text.includes('Fix the signup bug'))).toBe(true)
    expect(notes.some((n) => n.text.includes('Review morning Earthly Identity scan'))).toBe(false)
  })

  it('falls back to the existing templated plan when generatePlan resolves null', async () => {
    const doc = createInitialMyGoalsDocument(2026, '', new Date().toISOString())
    const saved: Array<{ patch: unknown }> = []
    await ensureMidnightDailyPlan({
      personId: 'proj-demo2',
      today: '2026-12-06',
      getGoals: async () => doc,
      saveDayResult: async (_p, _d, patch) => { saved.push({ patch }); return doc },
      generatePlan: async () => null
    })
    const notes = (saved[0]!.patch as { notes: Array<{ text: string }> }).notes
    expect(notes.some((n) => n.text.includes('Review morning Earthly Identity scan'))).toBe(true)
  })
})
