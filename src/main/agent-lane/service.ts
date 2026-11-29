import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import type { LaneAct, LaneBranch, LaneState, LaneTicket } from '../../shared/agent-lane'
import { git, realRun, type Run } from './git'
import { MAX_TRIES, runTask, type AgentEdit, type Ticket } from './runner'
import { laneDir, type Check } from './lane'
import type { LanePolicy } from './policy'

export const MAX_PER_DAY = 3
export const MAX_BRANCHES = 5
export const AUTO_OFF_AFTER = 3
export const MAX_PROPOSALS_PER_DAY = 5
const DEFAULT_PATHS = ['src/renderer/src/components/agents/**', 'src/renderer/src/lib/**', 'tests/ui/**', 'tests/unit/**']

interface Saved { enabled: boolean; failStreak: number; tickets: LaneTicket[] }
export interface ServiceDeps { dir: string; repo: string; policy: LanePolicy; edit: AgentEdit; checks: { typecheck: Check; tests: Check }; run?: Run; now?: () => Date; worktreeDir?: string }

/**
 * The owner's side of the lane: kill switch (default OFF), tickets the owner approves, running an approved ticket, and the list of
 * agent branches to review. It has no merge, push or delete: the review page only gives the owner the commands to run themselves.
 */
export class LaneService {
  private busy = false
  constructor(private readonly d: ServiceDeps) {}
  private get file(): string { return join(this.d.dir, 'lane.json') }
  private now = (): Date => this.d.now?.() ?? new Date()
  private load(): Saved { try { return existsSync(this.file) ? { enabled: false, failStreak: 0, tickets: [], ...(JSON.parse(readFileSync(this.file, 'utf8')) as Partial<Saved>) } : { enabled: false, failStreak: 0, tickets: [] } } catch { return { enabled: false, failStreak: 0, tickets: [] } } }
  private save(s: Saved): void { mkdirSync(dirname(this.file), { recursive: true, mode: 0o700 }); atomicWriteFileSync(this.file, JSON.stringify(s, null, 2), { mode: 0o600 }) }

  async branches(): Promise<LaneBranch[]> {
    const run = this.d.run ?? realRun
    try {
      const refs = (await git(['for-each-ref', '--format=%(refname:short)|%(objectname)|%(committerdate:iso-strict)|%(subject)', 'refs/heads/agent/improve/'], this.d.repo, run)).split('\n').filter(Boolean)
      return await Promise.all(refs.map(async (l): Promise<LaneBranch> => {
        const [branch, sha, date, ...sub] = l.split('|')
        const files = (await git(['diff', '--name-only', `main...${branch}`], this.d.repo, run).catch(() => '')).split('\n').filter(Boolean)
        const stat = (await git(['diff', '--shortstat', `main...${branch}`], this.d.repo, run).catch(() => '')).trim()
        const ahead = Number((await git(['rev-list', '--count', `main..${branch}`], this.d.repo, run).catch(() => '0')).trim()) || 0
        return { branch: branch!, sha: sha!, date: date!, subject: sub.join('|'), files, stat, ahead }
      }))
    } catch { return [] }
  }

  async state(): Promise<LaneState> {
    const s = this.load()
    const available = existsSync(join(this.d.repo, '.git'))
    return { available, reason: available ? undefined : 'The agent lane needs the source checkout (a .git folder next to the app); this install has none.', enabled: s.enabled && available, failStreak: s.failStreak, tickets: [...s.tickets].reverse(), branches: available ? await this.branches() : [], maxPerDay: MAX_PER_DAY, maxBranches: MAX_BRANCHES }
  }

  async act(a: LaneAct): Promise<LaneState> {
    const s = this.load()
    const find = (id: string): LaneTicket => { const t = s.tickets.find((x) => x.id === id); if (!t) throw new Error('No such ticket.'); return t }
    if (a.action === 'enable') { s.enabled = a.on; if (a.on) s.failStreak = 0; this.save(s) }
    else if (a.action === 'propose') {
      const title = a.title.trim().slice(0, 120); const why = a.why.trim().slice(0, 500)
      if (!title || !why) throw new Error('A ticket needs a title and a reason.')
      const day = this.now().toISOString().slice(0, 10)
      if (s.tickets.filter((x) => x.createdAt.startsWith(day)).length >= MAX_PROPOSALS_PER_DAY) throw new Error(`At most ${MAX_PROPOSALS_PER_DAY} tickets can be proposed a day.`)
      s.tickets.push({ id: `T-${randomUUID().slice(0, 6)}`, title, why, evidence: (a.evidence ?? '').trim().slice(0, 500) || 'asked by the owner', allowedPaths: a.allowedPaths?.length ? a.allowedPaths.slice(0, 10) : DEFAULT_PATHS, status: 'proposed', createdAt: this.now().toISOString() })
      this.save(s)
    } else if (a.action === 'approve') {
      const t = find(a.id); if (t.status !== 'proposed') throw new Error('Only a proposed ticket can be approved.')
      const day = this.now().toISOString().slice(0, 10)
      if (s.tickets.filter((x) => x.approvedAt?.startsWith(day)).length >= MAX_PER_DAY) throw new Error(`At most ${MAX_PER_DAY} tickets can be approved a day.`)
      t.status = 'approved'; t.approvedAt = this.now().toISOString(); this.save(s)
    } else if (a.action === 'reject') { const t = find(a.id); if (t.status === 'running') throw new Error('It is running.'); t.status = 'rejected'; this.save(s) }
    else await this.start(a.id, s)
    return this.state()
  }

  /** Starts an approved ticket in the background (one at a time); the owner's click on "Run" is the start. */
  private async start(id: string, s: Saved): Promise<void> {
    const t = s.tickets.find((x) => x.id === id)
    if (!t || t.status !== 'approved') throw new Error('Only an approved ticket can run.')
    if (!s.enabled) throw new Error('The agent lane is switched off.')
    if (this.busy) throw new Error('Another ticket is running.')
    if ((await this.branches()).filter((b) => b.ahead > 0).length >= MAX_BRANCHES) throw new Error(`There are already ${MAX_BRANCHES} unmerged agent branches; merge or discard some first.`)
    this.busy = true; t.status = 'running'; this.save(s)
    void this.work(t).finally(() => { this.busy = false })
  }

  private async work(t: LaneTicket): Promise<void> {
    const tk: Ticket = { id: t.id, title: t.title, why: t.why, evidence: t.evidence, allowedPaths: t.allowedPaths }
    let out: { branch: string; committed: string | null; tries: number; note: string }
    try {
      const base = await this.d.checks.tests(this.d.repo)
      const r = await runTask(tk, this.d.repo, this.d.edit, { policy: this.d.policy, checks: this.d.checks, baseTestCount: base.testCount ?? 0, run: this.d.run }, join(this.d.worktreeDir ?? laneDir(), t.id))
      out = { branch: r.branch, committed: r.committed, tries: r.tries, note: r.committed ? `Committed after ${r.tries} try/tries. Review it, then merge it yourself.` : `Dropped after ${MAX_TRIES} tries: ${r.lastGates.filter((g) => !g.ok).map((g) => `${g.gate} (${g.detail})`).join('; ')}` }
    } catch (e) { out = { branch: '', committed: null, tries: 0, note: `Could not run: ${e instanceof Error ? e.message : String(e)}` } }
    const s = this.load(); const x = s.tickets.find((y) => y.id === t.id)
    if (x) { x.status = out.committed ? 'committed' : 'dropped'; x.branch = out.branch || undefined; x.commit = out.committed ?? undefined; x.note = out.note }
    s.failStreak = out.committed ? 0 : s.failStreak + 1
    if (s.failStreak >= AUTO_OFF_AFTER) { s.enabled = false; if (x) x.note += ` The lane switched itself off after ${AUTO_OFF_AFTER} failed tickets in a row.` }
    this.save(s)
  }
}
