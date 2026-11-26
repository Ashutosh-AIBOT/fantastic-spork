// @vitest-environment jsdom
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { runMorningRoutine, getMorningReportsDir, todayDateString } from '../../../src/main/laptop/morning-routine'
import { cardActivityToday } from '../../../src/main/laptop/morning-report-v2'
import { CardActivityStore } from '../../../src/main/card-activity'
import { MorningVerdict } from '../../../src/renderer/src/components/smart-ai/person/MorningVerdict'
import type { MalwareScanReport } from '../../../src/shared/laptop'
import type { MorningRoutineReport } from '../../../src/shared/laptop-routine'

const temps: string[] = []
const temp = (p: string): string => { const d = mkdtempSync(join(tmpdir(), p)); temps.push(d); return d }
afterEach(() => { while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true }) })

const mini = (high = 0): MalwareScanReport => ({
  at: Date.now(), mode: 'mini', durationMs: 1, exitCode: 0, memAvailableMiB: 3000, clamavRan: false, iocFileUsed: null,
  suppressedAllowlistCount: 0, findings: [], counts: { critical: 0, high, check: 0, login: 0, info: 0 }, toolsRun: []
})
const noPlan = async () => ({ at: Date.now(), repos: [], safeReposCount: 0, reclaimable: [], totalSafeReposBytes: 0, totalReclaimableBytes: 0 })

describe('Morning Report v2 is part of the real morning run (ticket 28)', () => {
  it('the saved report carries the verdict, today\'s activity stats and a trend that ends today', async () => {
    const home = temp('morning-v2-')
    const reportsDir = getMorningReportsDir(home)
    mkdirSync(reportsDir, { recursive: true })
    const yesterday = { date: '2026-11-25', miniScan: mini(2), syncSummary: { syncedCount: 1 }, vaultBackup: { ok: true } }
    writeFileSync(join(reportsDir, '2026-11-25.json'), JSON.stringify(yesterday))
    const now = new Date('2026-11-26T07:05:00Z')
    const r = await runMorningRoutine({
      homeDir: home, force: true, now: () => now, scanReposFn: async () => [], miniScanFn: async () => mini(0), cleanupPlanFn: noPlan,
      memAvailableFn: () => 3000, purgeTrashFn: () => 0, vaultBackupFn: async () => ({ ran: false, ok: true, note: 'off' }),
      activityStatsFn: () => ({ totalEventsToday: 7, activeCardsCount: 2 })
    })
    expect(r.cardActivityStats).toEqual({ totalEventsToday: 7, activeCardsCount: 2 })
    expect(r.verdict?.allGood).toBe(true)
    expect(r.verdict?.activitySummary).toBe('Activity: 7 event(s) across 2 card(s)')
    expect(r.trend?.map((p) => [p.date, p.findingsCount])).toEqual([['2026-11-25', 2], [todayDateString(now), 0]])
    const saved = JSON.parse(readFileSync(join(reportsDir, `${todayDateString(now)}.json`), 'utf8')) as MorningRoutineReport
    expect(saved.verdict?.headline).toContain('All good')
  })

  it('a HIGH finding turns the verdict into "approval needed"', async () => {
    const home = temp('morning-v2-high-')
    const r = await runMorningRoutine({
      homeDir: home, force: true, scanReposFn: async () => [], miniScanFn: async () => mini(1), cleanupPlanFn: noPlan,
      memAvailableFn: () => 3000, purgeTrashFn: () => 0, vaultBackupFn: async () => ({ ran: false, ok: true, note: 'off' }), activityStatsFn: () => undefined
    })
    expect(r.verdict?.allGood).toBe(false)
    expect(r.verdict?.headline).toMatch(/1 finding\(s\).*approval needed/)
  })

  it('counts today\'s events per card from the real per-card files', () => {
    const store = new CardActivityStore(temp('act-'))
    const t = Date.parse('2026-11-26T10:00:00')
    store.append([{ t, cardId: 'card-a', level: 'L12', kind: 'click' }, { t, cardId: 'card-a', level: 'L12', kind: 'click' }, { t, cardId: 'card-b', level: 'L6', kind: 'open' }])
    const day = todayDateString(new Date(t))
    expect(cardActivityToday(store, day)).toEqual({ totalEventsToday: 3, activeCardsCount: 2 })
    expect(cardActivityToday(store, '2001-01-01')).toEqual({ totalEventsToday: 0, activeCardsCount: 0 })
    expect(cardActivityToday(null, day)).toBeUndefined()
  })

  it('the banner shows the verdict and one bar per morning', () => {
    const report = {
      verdict: { allGood: false, headline: '2 finding(s) — approval needed', vaultSummary: 'Vault: OK (3 files)', activitySummary: 'Activity: 1 event(s) across 1 card(s)', cleanupSummary: 'Cleanup: 0 repo(s), 0 reclaimable item(s)' },
      trend: [{ date: '2026-11-25', findingsCount: 0, syncedRepos: 1, vaultOk: true }, { date: '2026-11-26', findingsCount: 2, syncedRepos: 0, vaultOk: true }]
    } as unknown as MorningRoutineReport
    render(React.createElement(MorningVerdict, { report }))
    expect(screen.getByTestId('morning-verdict-headline').textContent).toContain('approval needed')
    expect(screen.getByTestId('morning-trend').children).toHaveLength(2)
    fireEvent.mouseOver(screen.getByTestId('morning-trend').children[1]!)
    expect((screen.getByTestId('morning-trend').children[1] as HTMLElement).title).toContain('2026-11-26: 2 finding(s)')
  })
})
