import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { tagFileOf, writeTag, type CosmicTag } from './layout'

export const TOPICS = ['ai-models', 'rag-search', 'scrapers', 'ui', 'security', 'tools'] as const
export type Topic = (typeof TOPICS)[number]

export interface ScanVerdict { clean: boolean; summary: string; report?: string }
export interface QuarantineDeps {
  root: string
  /** `git` with a fixed, safe set of options (tests inject a fake). */
  git?: (args: string[], cwd?: string) => Promise<string>
  /** The app's malware scanner on one folder (security-scanner, targeted mode). */
  scan: (dir: string) => Promise<ScanVerdict>
  now?: () => number
}

const GITHUB = /^https:\/\/github\.com\/([A-Za-z0-9_.-]{1,100})\/([A-Za-z0-9_.-]{1,100}?)(?:\.git)?\/?$/
/** Only plain public GitHub repo addresses: no other hosts, protocols, ports or credentials in the URL. */
export function parseGitHubUrl(url: string): { owner: string; repo: string; url: string } | null {
  const m = GITHUB.exec(url.trim())
  if (!m || m[1] === '.' || m[1] === '..' || m[2] === '.' || m[2] === '..') return null
  return { owner: m[1]!, repo: m[2]!, url: `https://github.com/${m[1]}/${m[2]}.git` }
}

/** No hooks, no submodules, no other protocols, no prompts, no LFS filters: a clone that only writes files. */
const SAFE = ['-c', 'core.hooksPath=/dev/null', '-c', 'protocol.allow=never', '-c', 'protocol.https.allow=always', '-c', 'core.symlinks=false', '-c', 'filter.lfs.process=', '-c', 'filter.lfs.smudge=', '-c', 'filter.lfs.required=false', '-c', 'submodule.recurse=false']
const realGit = (args: string[], cwd?: string): Promise<string> => new Promise((resolve, reject) => {
  execFile('git', [...SAFE, ...args], { cwd, timeout: 300_000, maxBuffer: 4_000_000, env: { PATH: process.env.PATH ?? '/usr/bin:/bin', HOME: process.env.HOME ?? '/tmp', GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1', GIT_CONFIG_NOSYSTEM: '1' } }, (err, stdout) => (err ? reject(err) : resolve(String(stdout))))
})

const LICENCE = /^(licen[cs]e|copying)(\.(md|txt))?$/i
function licenceOf(dir: string): string {
  const f = readdirSync(dir).find((n) => LICENCE.test(n))
  if (!f) return 'none found'
  const t = readFileSync(join(dir, f), 'utf8').slice(0, 2000)
  return /MIT License/i.test(t) ? 'MIT' : /Apache License/i.test(t) ? 'Apache-2.0' : /GNU GENERAL PUBLIC LICENSE/i.test(t) ? 'GPL' : /BSD/i.test(t) ? 'BSD' : /Mozilla Public License/i.test(t) ? 'MPL-2.0' : f
}

/**
 * Open-source downloads (plan v4 §V, ticket W-2). A clone goes to `10-opensource/_quarantine/<owner>-<repo>@<sha>`
 * with hooks, submodules, symlinks and LFS filters off; nothing in it is run or installed. The app's malware scanner
 * checks it; only a clean repo can be moved to a topic folder. The tag records where it came from, the commit, the
 * licence and the scan.
 */
export class Quarantine {
  private readonly git: NonNullable<QuarantineDeps['git']>
  private readonly now: () => number
  constructor(private readonly d: QuarantineDeps) { this.git = d.git ?? realGit; this.now = d.now ?? Date.now }

  private q(): string { return join(this.d.root, '10-opensource', '_quarantine') }

  async fetch(url: string, why: string, card?: string): Promise<{ dir: string; tag: CosmicTag }> {
    const g = parseGitHubUrl(url)
    if (!g) throw new Error('Only https://github.com/<owner>/<repo> addresses can be downloaded.')
    mkdirSync(this.q(), { recursive: true, mode: 0o700 })
    const tmp = join(this.q(), `.incoming-${g.owner}-${g.repo}-${this.now()}`)
    await this.git(['clone', '--depth', '1', '--no-recurse-submodules', '--single-branch', g.url, tmp])
    const sha = (await this.git(['rev-parse', '--short=12', 'HEAD'], tmp)).trim()
    const dir = join(this.q(), `${g.owner}-${g.repo}@${sha}`)
    if (existsSync(dir)) throw new Error(`Already in quarantine: ${g.owner}/${g.repo}@${sha}`)
    renameSync(tmp, dir)
    const scan = await this.d.scan(dir).catch((e: unknown) => ({ clean: false, summary: `scan failed: ${e instanceof Error ? e.message : String(e)}` }))
    const tag: CosmicTag = { what: `open-source repo ${g.owner}/${g.repo} (commit ${sha})`, from: `https://github.com/${g.owner}/${g.repo}`, when: new Date(this.now()).toISOString(), why: why.slice(0, 500), card, scan: { at: new Date(this.now()).toISOString(), clean: scan.clean, report: scan.summary.slice(0, 500) }, licence: licenceOf(dir) }
    writeTag(dir, tag)
    return { dir, tag }
  }

  list(): Array<{ name: string; tag: CosmicTag | null }> {
    if (!existsSync(this.q())) return []
    return readdirSync(this.q()).filter((n) => !n.startsWith('.') && !n.endsWith('.json')).map((name) => {
      try { return { name, tag: JSON.parse(readFileSync(tagFileOf(join(this.q(), name)), 'utf8')) as CosmicTag } } catch { return { name, tag: null } }
    })
  }

  /** Moves a repo out of quarantine, only when its last scan was clean. */
  release(name: string, topic: Topic): string {
    if (!TOPICS.includes(topic)) throw new Error('Unknown topic.')
    if (!/^[\w.-]+@[0-9a-f]{7,40}$/.test(name)) throw new Error('Unknown repo.')
    const from = join(this.q(), name)
    const tag = JSON.parse(readFileSync(tagFileOf(from), 'utf8')) as CosmicTag
    if (!tag.scan?.clean) throw new Error('This repo did not pass the security scan; it stays in quarantine.')
    const to = join(this.d.root, '10-opensource', topic, name)
    mkdirSync(join(this.d.root, '10-opensource', topic), { recursive: true, mode: 0o700 })
    renameSync(from, to)
    return to
  }
}
