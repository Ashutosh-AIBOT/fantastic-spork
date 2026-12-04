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

    const first = await ensureMidnightDailyPlan({
      personId: 'vp-person-ashutosh',
      today: '2026-12-03',
      getGoals: async () => doc,
      saveDayResult,
      recordJournal
    })
    expect(first).toBe(true)
    expect(saveDayResult).toHaveBeenCalledTimes(1)
    expect(savedNotes.length).toBeGreaterThanOrEqual(4)
    expect(recordJournal).toHaveBeenCalledTimes(1)

    const second = await ensureMidnightDailyPlan({
      personId: 'vp-person-ashutosh',
      today: '2026-12-03',
      getGoals: async () => doc,
      saveDayResult,
      recordJournal
    })
    expect(second).toBe(false)
    expect(saveDayResult).toHaveBeenCalledTimes(1)
  })
})
