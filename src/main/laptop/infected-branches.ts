import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import type { InfectedBranchTriageItem } from '../../shared/laptop'

const execFileAsync = promisify(execFile)

export const HISTORICAL_INFECTED_REPOS = [
  'Orbit-Dashboards',
  'functional-spatula',
  'paperclip',
  'B.JobPortalApp'
] as const

const SAFE_BRANCHES = new Set(['main', 'master', 'yami', 'develop', 'dev'])

async function gitOut(repoPath: string, args: string[]): Promise<string> {
  try {
    const res = await execFileAsync('git', ['-C', repoPath, ...args], {
      timeout: 5000,
      maxBuffer: 512_000
    })
    return res.stdout.trim()
  } catch {
    return ''
  }
}

export async function inspectInfectedBranches(
  opts: { searchRoots?: string[]; repoNames?: readonly string[] } = {}
): Promise<InfectedBranchTriageItem[]> {
  const home = homedir()
  const roots = opts.searchRoots ?? [
    join(home, 'Desktop'),
    join(home, 'Desktop', 'Creator-Workshop')
  ]
  const names = opts.repoNames ?? HISTORICAL_INFECTED_REPOS
  const items: InfectedBranchTriageItem[] = []

  for (const repoName of names) {
    let repoPath: string | null = null
    for (const root of roots) {
      const candidate = join(root, repoName)
      if (existsSync(join(candidate, '.git'))) {
        repoPath = candidate
        break
      }
    }

    if (!repoPath) {
      items.push({
        repoName,
        repoPath: null,
        exists: false,
        currentBranch: null,
        infectedBranches: [],
        dirtyCount: 0,
        recommendedCommands: [],
        status: 'not-found'
      })
      continue
    }

    const [currentBranch, branchesRaw, statusRaw] = await Promise.all([
      gitOut(repoPath, ['rev-parse', '--abbrev-ref', 'HEAD']),
      gitOut(repoPath, ['for-each-ref', '--format=%(refname:short)', 'refs/heads']),
      gitOut(repoPath, ['status', '--porcelain'])
    ])

    const branches = branchesRaw
      .split('\n')
      .map((b) => b.trim())
      .filter(Boolean)

    const infectedBranches = branches.filter(
      (b) => !SAFE_BRANCHES.has(b) && !b.startsWith('feature/nvidia-nim-')
    )
    const dirtyCount = statusRaw ? statusRaw.split('\n').filter(Boolean).length : 0

    const recommendedCommands: string[] = []
    for (const branch of infectedBranches) {
      recommendedCommands.push(`git -C "${repoPath}" log -n 5 --oneline "${branch}"`)
      recommendedCommands.push(`git -C "${repoPath}" branch -D "${branch}"`)
    }

    items.push({
      repoName,
      repoPath,
      exists: true,
      currentBranch: currentBranch || null,
      infectedBranches,
      dirtyCount,
      recommendedCommands,
      status: infectedBranches.length > 0 ? 'needs-triage' : 'clean'
    })
  }

  return items
}
