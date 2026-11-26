import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { assessRepoBackup, runCleanupAdvisorV2 } from '../../../security-scanner/cleanup/advisor-v2'

function gitSync(cwd: string, args: string[]): string {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).trim()
}

function initPushedRepo(baseDir: string, name: string): string {
  const remoteDir = join(baseDir, `${name}-remote.git`)
  const repoDir = join(baseDir, name)
  mkdirSync(remoteDir, { recursive: true })
  mkdirSync(repoDir, { recursive: true })
  gitSync(remoteDir, ['init', '--bare'])
  gitSync(repoDir, ['init', '-b', 'main'])
  gitSync(repoDir, ['config', 'user.email', 'test@example.com'])
  gitSync(repoDir, ['config', 'user.name', 'Test'])
  writeFileSync(join(repoDir, 'README.md'), 'hello\n')
  gitSync(repoDir, ['add', 'README.md'])
  gitSync(repoDir, ['commit', '-m', 'init'])
  gitSync(repoDir, ['remote', 'add', 'origin', remoteDir])
  gitSync(repoDir, ['push', '-u', 'origin', 'main'])
  return repoDir
}

describe('Ticket 26: Cleanup Advisor v2', () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'cosmic-advisor-v2-'))
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('classifies unpushed branch, stash, untracked .env as partial and fully pushed repo as full', async () => {
    const cleanRepo = initPushedRepo(root, 'clean-repo')
    const cleanRes = await assessRepoBackup(cleanRepo, {
      nowMs: Date.now() + 90 * 24 * 60 * 60 * 1000,
      bytes: 1024
    })
    expect(cleanRes.backedUp).toBe('full')
    expect(cleanRes.safeToSuggest).toBe(true)

    const branchRepo = initPushedRepo(root, 'branch-repo')
    gitSync(branchRepo, ['checkout', '-b', 'unpushed-side'])
    writeFileSync(join(branchRepo, 'side.txt'), 'wip\n')
    gitSync(branchRepo, ['add', 'side.txt'])
    gitSync(branchRepo, ['commit', '-m', 'side'])
    const branchRes = await assessRepoBackup(branchRepo)
    expect(branchRes.backedUp).toBe('partial')
    expect(branchRes.unpushedBranches).toContain('unpushed-side')

    const stashRepo = initPushedRepo(root, 'stash-repo')
    writeFileSync(join(stashRepo, 'README.md'), 'modified\n')
    gitSync(stashRepo, ['stash', 'push', '-m', 'wip'])
    const stashRes = await assessRepoBackup(stashRepo)
    expect(stashRes.backedUp).toBe('partial')
    expect(stashRes.stashesCount).toBe(1)

    const envRepo = initPushedRepo(root, 'env-repo')
    writeFileSync(join(envRepo, '.env'), 'SECRET=123\n')
    const envRes = await assessRepoBackup(envRepo)
    expect(envRes.backedUp).toBe('partial')
    expect(envRes.untrackedFiles).toContain('.env')
  })

  it('runs across 150 repos with concurrency <= 4 well under 2 minutes', async () => {
    const paths = Array.from({ length: 150 }, (_, i) => `/tmp/repo-${i}`)
    let active = 0
    let maxActive = 0
    const t0 = performance.now()
    const list = await runCleanupAdvisorV2(paths, {
      concurrency: 4,
      assessFn: async (repoPath) => {
        active++
        maxActive = Math.max(maxActive, active)
        await new Promise((r) => setTimeout(r, 1))
        active--
        return {
          repoPath,
          backedUp: 'full',
          remoteUrl: 'https://github.com/test/repo',
          unpushedBranches: [],
          stashesCount: 0,
          untrackedFiles: [],
          missing: [],
          unusedDays: 90,
          bytes: 100,
          safeToSuggest: true,
          recoveryHint: 'git clone',
          reason: 'ok'
        }
      }
    })
    expect(list).toHaveLength(150)
    expect(maxActive).toBeLessThanOrEqual(4)
    expect(performance.now() - t0).toBeLessThan(120_000)
  })
})
