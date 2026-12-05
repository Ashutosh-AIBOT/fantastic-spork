import { describe, expect, it } from 'vitest'
import { computeTwoHourlyDelta } from '../../src/main/system-mode/delta-analyzer'
import type { MyGoalsDocument } from '../../src/shared/my-goals'
import { createEmptyYearPlan } from '../../src/shared/my-goals'
import type { StoredPersonSystemMode } from '../../src/main/system-mode/store'

function emptyGoals(): MyGoalsDocument {
  return { currentVersion: 1, versions: [{ version: 1, createdAt: '2026-12-01T00:00:00.000Z', author: 'system', changeNote: 'init', plan: createEmptyYearPlan(2026, '') }], resultsByDate: {} }
}

function emptyState(now: Date): StoredPersonSystemMode {
  return {
    active: true,
    startedAt: now.toISOString(),
    lastSeenAt: now.toISOString(),
    resumeGapMinutes: 0,
    todayDate: '2026-12-06',
    earthScan: { status: 'idle', lastScannedAt: null, summary: '', routedToWorkspace: false },
    queue: [],
    lastAnalysisAt: now.toISOString(),
    nextAnalysisAt: null,
    cardLastAnalyzed: {},
    snapshotsByCard: {},
    deltasByDate: {}
  }
}

describe('computeTwoHourlyDelta: per-card growth generalized beyond profile-home', () => {
  const now = new Date('2026-12-06T12:00:00.000Z')
  const cards = [{ cardId: 'freelancer-abc', cardLabel: 'Freelancer Card' }]

  it('reports a card\'s own goal-completion delta from its card-goals document, not just a waiting placeholder', () => {
    const cardDoc: MyGoalsDocument = {
      ...emptyGoals(),
      resultsByDate: {
        '2026-12-06': {
          date: '2026-12-06', planVersionAtTime: 1, status: 'pending',
          actualDonePoints: ['Reached out to 3 new leads', 'Delivered the first draft'],
          extraWorkDone: [], blockers: [], notes: [], updatedAt: now.toISOString(), updatedBy: 'xomni'
        }
      }
    }
    const state = emptyState(now)
    const result = computeTwoHourlyDelta({
      personId: 'p1', state, goalsDoc: emptyGoals(), workEvents: [], cards, trigger: 'manual', now,
      cardGoals: { 'freelancer-abc': cardDoc }
    })
    const cardDelta = result.deltasByDate['2026-12-06']?.[0]?.cardDeltas.find((d) => d.cardId === 'freelancer-abc')
    expect(cardDelta).toBeDefined()
    expect(cardDelta?.completedDelta).toEqual(['Reached out to 3 new leads', 'Delivered the first draft'])
    expect(cardDelta?.improvements.some((i) => i.includes('Reached out to 3 new leads'))).toBe(true)
    expect(cardDelta?.improvements).not.toContain('Active — waiting for next jittered 2h–2h30m slot.')
  })

  it('only reports newly completed points on the next cycle, not ones already reported', () => {
    const now2 = new Date('2026-12-06T14:30:00.000Z')
    const cardDoc: MyGoalsDocument = {
      ...emptyGoals(),
      resultsByDate: {
        '2026-12-06': {
          date: '2026-12-06', planVersionAtTime: 1, status: 'pending',
          actualDonePoints: ['Task A done', 'Task B done'],
          extraWorkDone: [], blockers: [], notes: [], updatedAt: now2.toISOString(), updatedBy: 'xomni'
        }
      }
    }
    const state = emptyState(now)
    state.snapshotsByCard['freelancer-abc'] = { cardId: 'freelancer-abc', cardLabel: 'Freelancer Card', completedPoints: ['Task A done'], journalDoneIds: [] }

    const result = computeTwoHourlyDelta({
      personId: 'p1', state, goalsDoc: emptyGoals(), workEvents: [], cards, trigger: 'manual', now: now2,
      cardGoals: { 'freelancer-abc': cardDoc }
    })
    const cardDelta = result.deltasByDate['2026-12-06']?.[0]?.cardDeltas.find((d) => d.cardId === 'freelancer-abc')
    expect(cardDelta?.completedDelta).toEqual(['Task B done'])
  })

  it('falls back to the waiting placeholder when a card has no goals doc and no queue responses', () => {
    const state = emptyState(now)
    const result = computeTwoHourlyDelta({ personId: 'p1', state, goalsDoc: emptyGoals(), workEvents: [], cards, trigger: 'manual', now })
    const cardDelta = result.deltasByDate['2026-12-06']?.[0]?.cardDeltas.find((d) => d.cardId === 'freelancer-abc')
    expect(cardDelta?.improvements).toEqual(['Active — waiting for next jittered 2h–2h30m slot.'])
  })
})
