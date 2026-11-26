import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { assessRepoBackup } from '../../../security-scanner/cleanup/advisor-v2'
import { executeApprovedCleanup, withAdvisorV2 } from '../../../src/main/laptop/backup-cleanup'

const git = (cwd: string, args: string[]): string => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).trim()

function pushedRepo(home: string, name: string): string {
  const remote = join(home, 'remotes', `${name}.git`)
  const repo = join(home, 'projects', name)
  mkdirSync(remote, { recursive: true }); mkdirSync(repo, { recursive: true })
  git(remote, ['init', '--bare'])
  git(repo, ['init', '-b', 'main'])
  git(repo, ['config', 'user.email', 't@example.com']); git(repo, ['config', 'user.name', 'T'])
  writeFileSync(join(repo, '.gitignore'), 'node_modules/\n.env\n')
  writeFileSync(join(repo, 'README.md'), 'x\n')
  git(repo, ['add', '.']); git(repo, ['commit', '-m', 'init'])
  git(repo, ['remote', 'add', 'origin', remote]); git(repo, ['push', '-u', 'origin', 'main'])
  return repo
}

describe('Cleanup Advisor v2 guards the real cleanup (ticket 26)', () => {
  let home: string
  beforeEach(() => { home = mkdtempSync(join(tmpdir(), 'advisor-wiring-')) })
  afterEach(() => rmSync(home, { recursive: true, force: true }))

  it('rebuildable ignored folders (node_modules) do not block; an ignored .env does', async () => {
    const repo = pushedRepo(home, 'app')
    mkdirSync(join(repo, 'node_modules', 'x'), { recursive: true })
    writeFileSync(join(repo, 'node_modules', 'x', 'i.js'), '1')
    expect((await assessRepoBackup(repo)).backedUp).toBe('full')
    writeFileSync(join(repo, '.env'), 'TOKEN=only-copy\n')
    const a = await assessRepoBackup(repo)
    expect(a.backedUp).toBe('partial')
    expect(a.untrackedFiles).toContain('.env')
  })

  it('the quick check said safe, but an unpushed side branch makes the plan say not safe and why', async () => {
    const repo = pushedRepo(home, 'lib')
    git(repo, ['checkout', '-b', 'experiment']); writeFileSync(join(repo, 'e.txt'), 'e'); git(repo, ['add', '.']); git(repo, ['commit', '-m', 'e']); git(repo, ['checkout', 'main'])
    const r = await withAdvisorV2({ path: repo, safeToDelete: true })
    expect(r.safeToDelete).toBe(false)
    expect(r.backupMissing.join(' ')).toContain('experiment')
  })

  it('an approved delete is refused at the last moment when a .env is the only copy; the repo stays', async () => {
    const repo = pushedRepo(home, 'svc')
    writeFileSync(join(repo, '.env'), 'KEY=1\n')
    const res = await executeApprovedCleanup({ approvedRepoPaths: [repo], approvedTargetIds: [] }, { homeDir: home })
    expect(res.deletedRepos).toEqual([])
    expect(res.rejected[0]).toContain('not fully backed up')
    expect(existsSync(repo)).toBe(true)
  })

  it('a fully pushed, clean repo is still moved to the Cosmic trash on approval', async () => {
    const repo = pushedRepo(home, 'done')
    const res = await executeApprovedCleanup({ approvedRepoPaths: [repo], approvedTargetIds: [] }, { homeDir: home })
    expect(res.deletedRepos.map((d) => d.path)).toEqual([repo])
    expect(existsSync(repo)).toBe(false)
  })
})
