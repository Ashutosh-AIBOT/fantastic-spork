// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SmartAiRows } from '../../src/renderer/src/components/smart-ai'
import { Dashboard } from '../../src/renderer/src/components/smart-ai/person/Dashboard'
import { MyGoalsPage } from '../../src/renderer/src/components/smart-ai/person/MyGoalsPage'
import { createInitialMyGoalsDocument } from '../../src/shared/my-goals'

describe('MyGoals sidebar placement, clean Dashboard & UI workflow', () => {
  let doc = createInitialMyGoalsDocument(2026, 'Reach Stage 1 runway')
  const getMyGoals = vi.fn(async () => ({ ok: true as const, value: doc }))
  const saveMyGoalsPlan = vi.fn(async (_id: string, plan: typeof doc.versions[0]['plan'], note: string) => {
    doc = {
      ...doc,
      currentVersion: doc.currentVersion + 1,
      versions: [...doc.versions, { version: doc.currentVersion + 1, createdAt: '2026-12-01T10:00:00Z', author: 'user', changeNote: note, plan }]
    }
    return { ok: true as const, value: doc }
  })
  const logMyGoalsResult = vi.fn(async (_id: string, date: string, patch: Record<string, unknown>) => {
    doc = {
      ...doc,
      resultsByDate: {
        ...doc.resultsByDate,
        [date]: {
          date, planVersionAtTime: doc.currentVersion, status: (patch.status as 'completed') ?? 'completed',
          actualDonePoints: [], extraWorkDone: [], blockers: [], notes: [], updatedAt: '2026-12-01T11:00:00Z', updatedBy: 'user'
        }
      }
    }
    return { ok: true as const, value: doc }
  })

  beforeEach(() => {
    doc = createInitialMyGoalsDocument(2026, 'Reach Stage 1 runway')
    getMyGoals.mockClear(); saveMyGoalsPlan.mockClear(); logMyGoalsResult.mockClear()
    const sysState = {
      active: true, startedAt: '2026-12-02T09:00:00Z', lastSeenAt: '2026-12-02T09:00:00Z', resumeGapMinutes: 0,
      todayDate: '2026-12-02', earthScan: { status: 'done' as const, lastScannedAt: '2026-12-02T09:00:00Z', summary: 'Clean', routedToWorkspace: true },
      queue: [], lastAnalysisAt: null, nextAnalysisAt: '2026-12-02T16:00:00Z', cardLastAnalyzed: {}, deltasByDate: {}
    }
    ;(window as unknown as { api: unknown }).api = {
      people: {
        getMyGoals, saveMyGoalsPlan, logMyGoalsResult,
        getSystemMode: vi.fn(async () => ({ ok: true as const, value: sysState })),
        runSystemDeltaNow: vi.fn(async () => ({ ok: true as const, value: sysState })),
        runSystemQueueNow: vi.fn(async () => ({ ok: true as const, value: sysState }))
      },
      profiles: { setEmbedVisible: vi.fn(), clearCardSlackEmbed: vi.fn() }
    }
  })
  afterEach(() => { cleanup() })

  it('places MyGoals immediately after About in HOME and excludes full Goals from Dashboard', () => {
    const { unmount } = render(<SmartAiRows projectId="vp-ashutosh-card-profilehome" selected active="dashboard" onSelect={vi.fn()} />)
    const homeBtns = Array.from(document.querySelectorAll('[data-testid^="smart-row-"]')).map((el) => el.getAttribute('data-testid'))
    const aboutIdx = homeBtns.indexOf('smart-row-about')
    const myGoalsIdx = homeBtns.indexOf('smart-row-my-goals')
    const permIdx = homeBtns.indexOf('smart-row-card-permissions')
    expect(aboutIdx).toBeGreaterThan(-1)
    expect(myGoalsIdx).toBe(aboutIdx + 1)
    expect(permIdx).toBe(myGoalsIdx + 1)
    unmount()

    render(<Dashboard personId="vp-person-ashutosh" values={{}} entries={[]} go={vi.fn()} />)
    expect(screen.getByTestId('dash-today-focus')).toBeTruthy()
    expect(screen.queryByTestId('dash-goal')).toBeNull()
  })

  it('defaults to today with collapsed upper hierarchy, expands on demand, and drills Year -> Month -> Week -> Day', async () => {
    const now = new Date()
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const yesterday = new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - 1))
    const yestIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
    const curMonth = doc.versions[0].plan.months[now.getMonth()]
    curMonth.weeks = [
      {
        week: 1,
        title: 'Week 1',
        startDate: yestIso,
        endDate: todayIso,
        target: 'Ship core milestone',
        deliverables: [],
        comments: [],
        days: [
          { date: yestIso, title: 'Yesterday Plan', objective: 'Yest obj', points: [], resources: [], comments: [] },
          { date: todayIso, title: 'Today Plan', objective: 'Today obj', points: [], resources: [], comments: [] }
        ]
      }
    ]

    render(<MyGoalsPage personId="vp-person-ashutosh" values={{}} entries={[]} go={vi.fn()} />)
    await act(async () => undefined)

    // Today's Day Plan, Result & System Mode 3rd section are immediately visible by default (not yesterday)
    expect(screen.getByTestId(`mygoals-day-${todayIso}`)).toBeTruthy()
    expect(screen.getByTestId(`mygoals-system-${todayIso}`)).toBeTruthy()
    expect(screen.queryByTestId(`mygoals-day-${yestIso}`)).toBeNull()

    // Upper hierarchy cards start collapsed by default
    expect(screen.queryByTestId('mygoals-month-12')).toBeNull()
    expect(screen.queryByTestId('mygoals-save-year')).toBeNull()

    // Switch to yesterday and jump back to today
    if (yestIso !== todayIso) {
      await act(async () => { fireEvent.click(screen.getByTestId(`mygoals-day-pill-${yestIso}`)) })
      expect(screen.getByTestId(`mygoals-day-${yestIso}`)).toBeTruthy()
      await act(async () => { fireEvent.click(screen.getByTestId('mygoals-jump-today')) })
      expect(screen.getByTestId(`mygoals-day-${todayIso}`)).toBeTruthy()
    }

    // Expand Goal, Year, Month, Week cards
    await act(async () => { fireEvent.click(screen.getByTestId('mygoals-toggle-goal')) })
    await act(async () => { fireEvent.click(screen.getByTestId('mygoals-toggle-year')) })
    expect(screen.getByTestId('mygoals-month-12')).toBeTruthy()
    await act(async () => { fireEvent.click(screen.getByTestId('mygoals-toggle-month')) })
    await act(async () => { fireEvent.click(screen.getByTestId('mygoals-toggle-week')) })

    await act(async () => { fireEvent.click(screen.getByTestId('mygoals-month-12')) })
    await act(async () => { fireEvent.click(screen.getByTestId('mygoals-add-week')) })
    expect(saveMyGoalsPlan).toHaveBeenCalledTimes(1)

    await act(async () => { fireEvent.click(screen.getByTestId('mygoals-add-day')) })
    expect(saveMyGoalsPlan).toHaveBeenCalledTimes(2)

    await act(async () => { fireEvent.click(screen.getByTestId('mygoals-save-day-result')) })
    expect(logMyGoalsResult).toHaveBeenCalledTimes(1)
  })
})
