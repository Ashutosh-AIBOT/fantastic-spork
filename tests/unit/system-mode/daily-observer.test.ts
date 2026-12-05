import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DailyObserver } from '../../../src/main/system-mode/daily-observer'

const dirs: string[] = []
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }) })
const mkDir = (): string => { const d = mkdtempSync(join(tmpdir(), 'daily-observer-')); dirs.push(d); return d }

describe('DailyObserver', () => {
  it('runs the scan once for today, and returns the cached summary without re-scanning on a second call', async () => {
    const userData = mkDir()
    const scan = vi.fn(async () => ({ ok: true, summary: 'All clear.' }))
    const obs = new DailyObserver({ userData, runEarthScan: scan, now: () => new Date('2026-12-06T08:00:00') })
    const first = await obs.runOnceToday()
    expect(first.ranNow).toBe(true)
    expect(first.summary).toBe('All clear.')
    const second = await obs.runOnceToday()
    expect(second.ranNow).toBe(false)
    expect(second.summary).toBe('All clear.')
    expect(scan).toHaveBeenCalledTimes(1)
  })

  it('a fresh DailyObserver instance reading the same userData on the same day also skips re-scanning', async () => {
    const userData = mkDir()
    const scan1 = vi.fn(async () => ({ ok: true, summary: 'First.' }))
    await new DailyObserver({ userData, runEarthScan: scan1, now: () => new Date('2026-12-06T08:00:00') }).runOnceToday()
    const scan2 = vi.fn(async () => ({ ok: true, summary: 'Second.' }))
    const result = await new DailyObserver({ userData, runEarthScan: scan2, now: () => new Date('2026-12-06T20:00:00') }).runOnceToday()
    expect(result.ranNow).toBe(false)
    expect(result.summary).toBe('First.')
    expect(scan2).not.toHaveBeenCalled()
  })

  it('scans again on a new calendar day', async () => {
    const userData = mkDir()
    const scan = vi.fn(async () => ({ ok: true, summary: 'Day summary.' }))
    await new DailyObserver({ userData, runEarthScan: scan, now: () => new Date('2026-12-06T08:00:00') }).runOnceToday()
    const next = await new DailyObserver({ userData, runEarthScan: scan, now: () => new Date('2026-12-07T08:00:00') }).runOnceToday()
    expect(next.ranNow).toBe(true)
    expect(scan).toHaveBeenCalledTimes(2)
  })
})
