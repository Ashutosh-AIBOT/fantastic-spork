import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fullScanDueNow, lastScheduledFullSlot, miniTargetFor, runAutoScan, startScanSchedule, type ScanScheduleDeps } from '../../../src/main/laptop/scan-schedule'
import type { MalwareScanReport } from '../../../src/shared/laptop'

const temps: string[] = []
afterEach(() => { while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true }) })

const report = (high: number): MalwareScanReport => ({
  at: 1, mode: 'mini', durationMs: 1, exitCode: 0, memAvailableMiB: null, clamavRan: false, iocFileUsed: null, suppressedAllowlistCount: 0,
  findings: [], counts: { critical: 0, high, check: 0, login: 0, info: 0 }, toolsRun: []
})

function deps(over: Partial<ScanScheduleDeps> = {}): ScanScheduleDeps & { alerts: string[]; scans: Array<{ mode: string; targetPath?: string }> } {
  const dir = mkdtempSync(join(tmpdir(), 'sched-')); temps.push(dir)
  const alerts: string[] = []; const scans: Array<{ mode: string; targetPath?: string }> = []
  return {
    alerts, scans,
    scan: async (req) => { scans.push(req); return report(0) },
    now: () => new Date(), lastFullAt: () => null, onAcPower: () => true,
    isDir: () => false, exists: () => false,
    alert: (t, b) => alerts.push(`${t}: ${b}`),
    statePath: join(dir, 'last-auto-scan.json'),
    intelAgeDays: () => 0, refreshIntel: async () => undefined,
    ...over
  }
}

describe('automatic scans (ticket 16 on-download/on-clone, ticket 18 weekly Full)', () => {
  it('a new repo folder is scanned on its own; risky downloads scan their folder; the rest is ignored', () => {
    const d = { isDir: (p: string) => p.endsWith('/new-repo') || p.endsWith('/photos'), exists: (p: string) => p.endsWith('/new-repo/.git') }
    expect(miniTargetFor('/home/x/Creator-Workshop/new-repo', d)).toBe('/home/x/Creator-Workshop/new-repo')
    expect(miniTargetFor('/home/x/Downloads/photos', d)).toBeNull()
    expect(miniTargetFor('/home/x/Downloads/tool.AppImage', d)).toBe('/home/x/Downloads')
    expect(miniTargetFor('/home/x/Downloads/setup.zip', d)).toBe('/home/x/Downloads')
    expect(miniTargetFor('/home/x/Downloads/notes.txt', d)).toBeNull()
    expect(miniTargetFor('/home/x/Downloads/big.zip.crdownload', d)).toBeNull()
    expect(miniTargetFor('/home/x/Downloads/.hidden.sh', d)).toBeNull()
  })

  it('Full is due once per Sunday 03:00 slot; overdue runs wait for AC power', () => {
    const sunday4am = new Date(2026, 10, 29, 4, 0)
    expect(lastScheduledFullSlot(sunday4am).getDay()).toBe(0)
    expect(lastScheduledFullSlot(sunday4am).getHours()).toBe(3)
    expect(fullScanDueNow(sunday4am, null, false)).toBe(true)
    expect(fullScanDueNow(sunday4am, new Date(2026, 10, 29, 3, 30).getTime(), true)).toBe(false)
    const sunday2am = new Date(2026, 10, 29, 2, 0)
    expect(lastScheduledFullSlot(sunday2am).getDate()).toBe(22)
    const tuesday = new Date(2026, 11, 1, 12, 0)
    expect(fullScanDueNow(tuesday, new Date(2026, 10, 20).getTime(), false)).toBe(false)
    expect(fullScanDueNow(tuesday, new Date(2026, 10, 20).getTime(), true)).toBe(true)
  })

  it('is silent when clean, alerts on HIGH, and records the result for the Overview badge', async () => {
    const clean = deps()
    await runAutoScan(clean, 'mini', '/dl', 'new item: a.zip')
    expect(clean.alerts).toEqual([])
    expect(JSON.parse(readFileSync(clean.statePath, 'utf8')).counts.high).toBe(0)

    const bad = deps({ scan: async () => report(2) })
    await runAutoScan(bad, 'mini', '/repo', 'new item: repo')
    expect(bad.alerts).toHaveLength(1)
    expect(bad.alerts[0]).toContain('2 serious finding(s) in /repo')
  })

  it('a failing scan is logged, never thrown into the watcher', async () => {
    const d = deps({ scan: async () => { throw new Error('boom') } })
    await expect(runAutoScan(d, 'full', undefined, 'weekly')).resolves.toBeNull()
  })

  it('the running schedule refreshes stale intel daily, starts a due Full once, and stops cleanly', async () => {
    vi.useFakeTimers()
    try {
      let refreshes = 0
      const d = deps({ intelAgeDays: () => (refreshes ? 0 : null), refreshIntel: async () => { refreshes++ }, lastFullAt: () => null })
      const stop = startScanSchedule(d, [])
      await vi.advanceTimersByTimeAsync(15 * 60 * 1000)
      expect(refreshes).toBe(1)
      expect(d.scans.filter((s) => s.mode === 'full')).toHaveLength(1)
      stop()
      await vi.advanceTimersByTimeAsync(60 * 60 * 1000)
      expect(refreshes).toBe(1)
    } finally { vi.useRealTimers() }
  })
})
