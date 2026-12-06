// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MyGoalsSystemSection } from '../../src/renderer/src/components/smart-ai/person/MyGoalsSystemSection'
import type { SystemModeState } from '../../src/shared/system-mode'

afterEach(cleanup)

function state(over: Partial<SystemModeState> = {}): SystemModeState {
  return {
    active: true,
    startedAt: '2026-12-06T08:00:00.000Z',
    lastSeenAt: '2026-12-06T10:00:00.000Z',
    resumeGapMinutes: 0,
    todayDate: '2026-12-06',
    earthScan: { status: 'done', lastScannedAt: '2026-12-06T08:01:00.000Z', summary: 'All clear', routedToWorkspace: true },
    queue: [
      { id: 'q1', title: 'Check project tasks', level: 'L12', cadence: '2h-jitter', role: 'workspace-card', cardId: 'l12:freelance-1', enabled: true, status: 'done', retries: 0, lastRunAt: '2026-12-06T09:00:00.000Z', nextRunAt: '2026-12-06T11:10:00.000Z', response: 'All milestones on track.' }
    ],
    lastAnalysisAt: '2026-12-06T09:00:00.000Z',
    nextAnalysisAt: '2026-12-06T11:10:00.000Z',
    cardLastAnalyzed: {},
    deltasByDate: {
      '2026-12-06': [
        {
          id: 'hd1', date: '2026-12-06', fromIso: '2026-12-06T07:00:00.000Z', toIso: '2026-12-06T09:00:00.000Z', gapMinutes: 0, trigger: 'scheduled-2h',
          summaryPoints: ['Completed 1 new plan task(s): Fix the bug'],
          cardDeltas: [
            { cardId: 'profile-home', cardLabel: 'Profile Home', lastAnalyzedAt: '2026-12-06T09:00:00.000Z', completedDelta: ['Fix the bug'], improvements: ['Completed 1 new plan task(s): Fix the bug'] },
            { cardId: 'l12:freelance-1', cardLabel: 'Freelance Card', lastAnalyzedAt: '2026-12-06T09:00:00.000Z', completedDelta: ['Delivered first draft'], improvements: ["Today's plan: Reach out to 3 leads", 'Completed 1 goal task(s): Delivered first draft'] }
          ],
          createdAt: '2026-12-06T09:00:00.000Z'
        }
      ]
    },
    ...over
  }
}

describe('MyGoalsSystemSection: the reporting/visibility surface for schedules and per-card 2h growth', () => {
  it('lists every queued schedule task with its status, last/next run, and response', () => {
    render(<MyGoalsSystemSection date="2026-12-06" state={state()} onRunDelta={vi.fn()} onRunQueue={vi.fn()} />)
    expect(screen.getByText(/Check project tasks/)).toBeTruthy()
    expect(screen.getByText('All milestones on track.')).toBeTruthy()
  })

  it('shows each card\'s own 2h-2h30m improvement as a separate badge, not just the owner\'s', () => {
    render(<MyGoalsSystemSection date="2026-12-06" state={state()} onRunDelta={vi.fn()} onRunQueue={vi.fn()} />)
    expect(screen.getByText(/Profile Home: Completed 1 new plan task/)).toBeTruthy()
    expect(screen.getByText(/Freelance Card: Today's plan: Reach out to 3 leads/)).toBeTruthy()
  })

  it('calls onRunDelta from its button', () => {
    const onRunDelta = vi.fn(async () => undefined)
    render(<MyGoalsSystemSection date="2026-12-06" state={state()} onRunDelta={onRunDelta} onRunQueue={vi.fn()} />)
    fireEvent.click(screen.getByTestId('mygoals-run-delta'))
    expect(onRunDelta).toHaveBeenCalledTimes(1)
  })

  it('calls onRunQueue from its button', () => {
    const onRunQueue = vi.fn(async () => undefined)
    render(<MyGoalsSystemSection date="2026-12-06" state={state()} onRunDelta={vi.fn()} onRunQueue={onRunQueue} />)
    fireEvent.click(screen.getByTestId('mygoals-run-queue'))
    expect(onRunQueue).toHaveBeenCalledTimes(1)
  })

  it('shows a waiting message, not a crash, when nothing has run yet today', () => {
    render(<MyGoalsSystemSection date="2026-12-07" state={state()} onRunDelta={vi.fn()} onRunQueue={vi.fn()} />)
    expect(screen.getByText('No 2-hourly delta logged for 2026-12-07 yet.')).toBeTruthy()
  })
})
