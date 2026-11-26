import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BackupCleanupPlan, MalwareScanReport, WorkshopRepoEntry } from '../../src/shared/laptop'
import { isClamavAllowed, isEmergencyOom } from '../../security-scanner/core/runner'
import {
  getMorningReportsDir,
  getMorningTimerStatus,
  installMorningTimer,
  isMorningReportMissingForToday,
  runMorningCatchUpIfMissing,
  runMorningRoutine,
  todayDateString,
  weeklyFullScanDue
} from '../../src/main/laptop/morning-routine'
import { inspectInfectedBranches } from '../../src/main/laptop/infected-branches'

const temps: string[] = []
function makeTemp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  temps.push(dir)
  return dir
}

function git(cwd: string, args: string[]): string {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).trim()
}

function initRepo(dir: string, branch = 'main'): void {
  mkdirSync(dir, { recursive: true })
  execFileSync('git', ['init', '-b', branch, dir], { stdio: 'ignore' })
  git(dir, ['config', 'user.email', 'test@yamilogic.local'])
  git(dir, ['config', 'user.name', 'Test'])
  writeFileSync(join(dir, 'README.md'), '# hello\n', 'utf8')
  git(dir, ['add', 'README.md'])
  git(dir, ['commit', '-m', 'init'])
}

const cleanMini = (): MalwareScanReport => ({
  at: Date.now(), mode: 'mini', durationMs: 12, exitCode: 0, memAvailableMiB: 3200,
  clamavRan: false, iocFileUsed: null, suppressedAllowlistCount: 0, findings: [],
  counts: { critical: 0, high: 0, check: 0, login: 0, info: 0 }, toolsRun: ['scan-mac-linux.sh']
})

const emptyPlan = (): BackupCleanupPlan => ({
  at: Date.now(), repos: [], safeReposCount: 0, reclaimable: [], totalSafeReposBytes: 0, totalReclaimableBytes: 0
})

afterEach(() => {
  while (temps.length > 0) rmSync(temps.pop()!, { recursive: true, force: true })
})

describe('Ticket 09: morning-routine & systemd timer', () => {
  it('runs sync + mini scan + cleanup proposal, persists report, and deduplicates same-day runs', async () => {
    const home = makeTemp('morning-home-')
    const fixedNow = new Date('2026-11-26T07:05:00Z')
    let scanCalls = 0

    const repo: WorkshopRepoEntry = {
      name: 'demo-fork', path: join(home, 'demo-fork'), mode: 'yami-fork',
      originUrl: 'https://github.com/yamilogic/demo-fork.git', upstreamUrl: 'https://github.com/up/demo-fork.git',
      defaultBranch: 'main', customBranch: 'yami', diskBytes: 1024, lastSyncedAt: null, lastStatus: 'idle'
    }

    const first = await runMorningRoutine({
      homeDir: home,
      trigger: 'systemd',
      now: () => fixedNow,
      scanReposFn: async () => [repo],
      syncRepoFn: async (n) => ({
        repoName: n, path: repo.path, mode: 'yami-fork', ok: true, status: 'synced',
        summary: 'Synced cleanly', syncedAt: fixedNow.toISOString()
      }),
      miniScanFn: async () => { scanCalls++; return cleanMini() },
      cleanupPlanFn: async () => ({
        ...emptyPlan(),
        safeReposCount: 1,
        totalSafeReposBytes: 2048,
        repos: [{ name: 'old-repo', path: join(home, 'old-repo'), bytes: 2048, branch: 'main', dirtyCount: 0, remote: 'https://github.com/yamilogic/old.git', hasRemote: true, aheadCount: 0, stashCount: 0, lastCommitAt: null, safeToDelete: true }]
      }),
      memAvailableFn: () => 2500
    })

    expect(scanCalls).toBe(1)
    expect(first.date).toBe(todayDateString(fixedNow))
    expect(first.syncSummary.syncedCount).toBe(1)
    expect(first.cleanupProposal.safeReposCount).toBe(1)
    expect(first.requiresUserApproval).toBe(true)
    expect(first.weeklyFullScanDue).toBe(true)
    expect(isMorningReportMissingForToday(getMorningReportsDir(home), fixedNow)).toBe(false)

    // Same-day non-forced run must deduplicate
    const second = await runMorningRoutine({
      homeDir: home,
      trigger: 'startup-catchup',
      now: () => fixedNow,
      miniScanFn: async () => { scanCalls++; return cleanMini() }
    })
    expect(scanCalls).toBe(1)
    expect(second.trigger).toBe('systemd')

    // Forced run executes again
    const third = await runMorningRoutine({
      homeDir: home,
      force: true,
      trigger: 'manual',
      now: () => fixedNow,
      scanReposFn: async () => [],
      miniScanFn: async () => { scanCalls++; return cleanMini() },
      cleanupPlanFn: async () => emptyPlan(),
      memAvailableFn: () => 2500
    })
    expect(scanCalls).toBe(2)
    expect(third.trigger).toBe('manual')
    expect(third.requiresUserApproval).toBe(false)
  })

  it('installs systemd user service + 07:00 timer and queries status via execFile args', async () => {
    const home = makeTemp('systemd-home-')
    const calls: Array<{ cmd: string; args: string[] }> = []
    const execFn = async (_cmd: string, args: string[]): Promise<{ ok: boolean; stdout: string; stderr: string }> => {
      calls.push({ cmd: _cmd, args })
      if (args.includes('is-enabled')) return { ok: true, stdout: 'enabled\n', stderr: '' }
      if (args.includes('is-active')) return { ok: true, stdout: 'active\n', stderr: '' }
      return { ok: true, stdout: '', stderr: '' }
    }

    const status = await installMorningTimer({ homeDir: home, execPath: '/usr/bin/cosmic-browser', execFn })
    expect(status.installed).toBe(true)
    expect(status.enabled).toBe(true)
    expect(status.active).toBe(true)
    expect(status.onCalendar).toBe('*-*-* 07:00:00')

    const serviceText = readFileSync(status.servicePath, 'utf8')
    const timerText = readFileSync(status.timerPath, 'utf8')
    expect(serviceText).toContain('Nice=19')
    expect(serviceText).toContain('IOSchedulingClass=idle')
    expect(timerText).toContain('OnCalendar=*-*-* 07:00:00')
    expect(timerText).toContain('Persistent=true')
    expect(calls.some((c) => c.cmd === 'systemctl' && c.args.includes('daemon-reload'))).toBe(true)
    expect(calls.some((c) => c.cmd === 'systemctl' && c.args.includes('enable'))).toBe(true)

    const checked = await getMorningTimerStatus({ homeDir: home, execFn })
    expect(checked.installed).toBe(true)
  })

  it('runs startup catch-up only when today report is missing', async () => {
    const home = makeTemp('catchup-home-')
    const fixedNow = new Date('2026-11-26T09:00:00Z')
    const miniSpy = vi.fn(async () => cleanMini())

    const ran = await runMorningCatchUpIfMissing({
      homeDir: home,
      now: () => fixedNow,
      scanReposFn: async () => [],
      miniScanFn: miniSpy,
      cleanupPlanFn: async () => emptyPlan(),
      memAvailableFn: () => 2500
    })
    expect(ran?.trigger).toBe('startup-catchup')
    expect(miniSpy).toHaveBeenCalledTimes(1)

    const skipped = await runMorningCatchUpIfMissing({
      homeDir: home,
      now: () => fixedNow,
      miniScanFn: miniSpy
    })
    expect(skipped).toBeNull()
    expect(miniSpy).toHaveBeenCalledTimes(1)
  })

  it('continues mini scan and cleanup proposal even when one repo sync throws', async () => {
    const home = makeTemp('morning-err-')
    const fixedNow = new Date('2026-11-26T07:10:00Z')
    const repo: WorkshopRepoEntry = {
      name: 'broken-repo', path: join(home, 'broken-repo'), mode: 'yami-fork',
      originUrl: 'https://github.com/yamilogic/broken.git', upstreamUrl: 'https://github.com/up/broken.git',
      defaultBranch: 'main', customBranch: 'yami', diskBytes: 512, lastSyncedAt: null, lastStatus: 'idle'
    }
    const report = await runMorningRoutine({
      homeDir: home,
      trigger: 'systemd',
      now: () => fixedNow,
      scanReposFn: async () => [repo],
      syncRepoFn: async () => { throw new Error('network timeout') },
      miniScanFn: async () => cleanMini(),
      cleanupPlanFn: async () => emptyPlan(),
      memAvailableFn: () => 2500
    })
    expect(report.syncSummary.errorCount).toBe(1)
    expect(report.syncSummary.notes[0]).toContain('broken-repo: network timeout')
    expect(report.miniScan.mode).toBe('mini')
    expect(existsSync(join(getMorningReportsDir(home), `${todayDateString(fixedNow)}.json`))).toBe(true)
  })
})

describe('Ticket 10: weekly full scan guards & infected branch triage', () => {
  it('enforces weekly full scan cadence, 1.8 GiB clamscan guard, and 512 MiB OOM floor', () => {
    const dir = makeTemp('weekly-')
    const now = Date.now()
    expect(weeklyFullScanDue(dir, null, now)).toBe(true)
    expect(weeklyFullScanDue(dir, now - 8 * 24 * 60 * 60 * 1000, now)).toBe(true)
    expect(weeklyFullScanDue(dir, now - 2 * 24 * 60 * 60 * 1000, now)).toBe(false)

    expect(isClamavAllowed(1844)).toBe(true)
    expect(isClamavAllowed(1843)).toBe(false)
    expect(isEmergencyOom(511)).toBe(true)
    expect(isEmergencyOom(512)).toBe(false)
  })

  it('inspects historical infected branches read-only without mutating git history', async () => {
    const root = makeTemp('triage-')
    const orbitDir = join(root, 'Orbit-Dashboards')
    initRepo(orbitDir, 'main')
    git(orbitDir, ['checkout', '-b', 'compromised-pr-12'])
    git(orbitDir, ['checkout', 'main'])

    const paperclipDir = join(root, 'paperclip')
    initRepo(paperclipDir, 'main')

    const items = await inspectInfectedBranches({
      searchRoots: [root],
      repoNames: ['Orbit-Dashboards', 'paperclip', 'functional-spatula']
    })

    const orbit = items.find((i) => i.repoName === 'Orbit-Dashboards')!
    expect(orbit.exists).toBe(true)
    expect(orbit.status).toBe('needs-triage')
    expect(orbit.infectedBranches).toEqual(['compromised-pr-12'])
    expect(orbit.recommendedCommands.some((c) => c.includes('branch -D "compromised-pr-12"'))).toBe(true)
    // Verify branch was NOT deleted automatically
    expect(git(orbitDir, ['branch', '--list', 'compromised-pr-12'])).toContain('compromised-pr-12')

    const paperclip = items.find((i) => i.repoName === 'paperclip')!
    expect(paperclip.status).toBe('clean')

    const spatula = items.find((i) => i.repoName === 'functional-spatula')!
    expect(spatula.status).toBe('not-found')
    expect(existsSync(join(root, 'functional-spatula'))).toBe(false)
  })
})

import { SafeDelete } from '../../security-scanner/cleanup/safe-delete'
describe('morning routine empties the Cosmic trash', () => {
  it('purges only trash items older than 7 days, in the home it runs for', async () => {
    const home = makeTemp('morning-trash-')
    const old = join(home, 'Desktop', 'old')
    const fresh = join(home, 'Desktop', 'fresh')
    for (const d of [old, fresh]) { mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'f'), 'x') }
    new SafeDelete(home, join(home, '.cosmic-security'), () => Date.now() - 8 * 24 * 3600 * 1000).delete([old], { mode: 'trash', reason: 'test', by: 'test' })
    new SafeDelete(home).delete([fresh], { mode: 'trash', reason: 'test', by: 'test' })
    const report = await runMorningRoutine({
      homeDir: home, force: true, scanReposFn: async () => [], miniScanFn: async () => cleanMini(), cleanupPlanFn: async () => emptyPlan(), memAvailableFn: () => 8000
    })
    expect(report.trashPurged).toBe(1)
    expect(new SafeDelete(home).listTrash().map((e) => e.originalPath)).toEqual([fresh])
  })
})
