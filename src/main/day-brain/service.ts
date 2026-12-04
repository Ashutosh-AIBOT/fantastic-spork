import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { extractPlan, type PlanTask } from '../../shared/day-plan'
import { modePrompt, QUICK } from '../../shared/chat-prompts'
import { rollupDay, type WorkEvent } from '../../shared/report-centre'
import { REVIEW_TIMES, replanReason, replanPrompt, type Proposal } from './replan'

/**
 * The day brain (docs/superpowers/specs/2026-11-29-xomni-daily-brain-design.md): when switched on, once a day at the chosen time
 * (or at the next check after the laptop wakes) an agent reads the scraped news and drafts today's plan. It only WRITES drafts:
 * the digest file and a plan draft. Nothing is scheduled, run or changed until the owner opens the draft and clicks.
 * Off by default. A daily budget counts agent runs (the agents do not report tokens); a busy laptop (battery, CPU, memory) waits.
 */
export type DayEngine = 'hermes' | 'agy' | 'claude' | 'openclaw'
export interface Draft { date: string; createdAt: string; engine: DayEngine; text: string; tasks: PlanTask[] }
export interface DayBrainState { enabled: boolean; time: string; engine: DayEngine; maxRunsPerDay: number; date: string; runs: number; running: boolean; waiting?: string; lastError?: string; draft: Draft | null; proposal: Proposal | null }
export interface DayBrainDeps { dir: string; ask: (engine: DayEngine, message: string) => Promise<string>; saveDigest: (date: string, text: string) => void; guard: () => { ok: boolean; why: string }; now?: () => Date; log?: (detail: string) => void; /** The Report Centre's journal: today's plan and its tasks. */ record?: (e: { kind: 'plan' | 'task'; title: string; detail?: string; taskId?: string; status?: 'open' | 'done' | 'missed'; source: string }) => void
  /** Today's lines of the work journal (to count missed tasks and find the open ones). */ work?: (day: string) => WorkEvent[]
  /** How many critical desk items arrived after this time. */ criticalSince?: (t: number) => number }

const DIGEST = QUICK.system.find((q) => q.id === 'digest')!.text
const PLAN = QUICK.goals.find((q) => q.id === 'plan-day')?.text ?? 'Plan my day around my goals and current stage. Use the morning report and what is already scheduled today.'
const localDate = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const hm = (d: Date): string => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
const DEFAULT: Omit<DayBrainState, 'draft' | 'running' | 'proposal'> = { enabled: false, time: '08:00', engine: 'hermes', maxRunsPerDay: 2, date: '', runs: 0 }

export class DayBrain {
  private running = false
  private waiting: string | undefined
  constructor(private readonly d: DayBrainDeps) {}
  private now = (): Date => this.d.now?.() ?? new Date()
  private get file(): string { return join(this.d.dir, 'state.json') }
  private load(): typeof DEFAULT & { lastError?: string; reviewed?: string[] } { try { return existsSync(this.file) ? { ...DEFAULT, ...(JSON.parse(readFileSync(this.file, 'utf8')) as object) } : { ...DEFAULT } } catch { return { ...DEFAULT } } }
  private save(s: ReturnType<DayBrain['load']>): void { mkdirSync(this.d.dir, { recursive: true, mode: 0o700 }); atomicWriteFileSync(this.file, JSON.stringify(s, null, 2), { mode: 0o600 }) }
  private draftFile = (date: string): string => join(this.d.dir, `draft-${date}.json`)
  private proposalFile = (date: string): string => join(this.d.dir, `proposal-${date}.json`)
  private proposalOf(date: string): Proposal | null { try { return existsSync(this.proposalFile(date)) ? ((JSON.parse(readFileSync(this.proposalFile(date), 'utf8')) as Proposal | null) ?? null) : null } catch { return null } }
  private draftOf(date: string): Draft | null { try { return existsSync(this.draftFile(date)) ? (JSON.parse(readFileSync(this.draftFile(date), 'utf8')) as Draft) : null } catch { return null } }
  /** A new day starts with a fresh run count. */
  private today(s: ReturnType<DayBrain['load']>): string { const t = localDate(this.now()); if (s.date !== t) { s.date = t; s.runs = 0; s.lastError = undefined; s.reviewed = [] } return t }

  state(): DayBrainState {
    const s = this.load(); const t = this.today(s)
    return { ...s, running: this.running, waiting: this.waiting, draft: this.draftOf(t), proposal: this.proposalOf(t) }
  }

  set(a: { enabled?: boolean; time?: string; engine?: DayEngine }): DayBrainState {
    const s = this.load(); this.today(s)
    if (typeof a.enabled === 'boolean') s.enabled = a.enabled
    if (a.time !== undefined) { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)) throw new Error('Time must be HH:MM (24 h).'); s.time = a.time }
    if (a.engine !== undefined) { if (!['hermes', 'agy', 'claude', 'openclaw'].includes(a.engine)) throw new Error('Unknown agent.'); s.engine = a.engine }
    this.save(s); return this.state()
  }

  discard(): DayBrainState { const t = localDate(this.now()); try { atomicWriteFileSync(this.draftFile(t), 'null') } catch { /* nothing to discard */ } return this.state() }

  /** The scheduled check: runs the day once when it is time, the budget allows and the laptop is not busy. */
  async tick(): Promise<void> {
    const s = this.load(); const t = this.today(s)
    if (s.enabled && !this.running && this.draftOf(t)?.text) { await this.review(s, t); return } // the plan exists: look at the day again at 12:00, 15:00 and 18:00
    if (!s.enabled || this.running || hm(this.now()) < s.time || this.draftOf(t)?.text || s.runs + 2 > s.maxRunsPerDay) { this.save(s); return }
    const g = this.d.guard()
    if (!g.ok) { this.waiting = g.why; return }
    this.waiting = undefined; await this.run(s, t)
  }

  /** The owner's "Run now": ignores the time but still counts against the daily budget. */
  async runNow(): Promise<DayBrainState> {
    const s = this.load(); const t = this.today(s)
    if (this.running) throw new Error('The day brain is already running.')
    if (s.runs + 2 > s.maxRunsPerDay) throw new Error(`The daily budget of ${s.maxRunsPerDay} agent runs is used up; it renews tomorrow.`)
    await this.run(s, t); return this.state()
  }


  private missedAndOpen(date: string): { missed: number; open: Array<{ taskId: string; title: string }> } {
    const tasks = rollupDay(date, this.d.work?.(date) ?? []).tasks
    return { missed: tasks.filter((x) => x.status === 'missed').length, open: tasks.filter((x) => x.status === 'open').map((x) => ({ taskId: x.taskId, title: x.title })) }
  }

  /** At each review time (once each): if something critical arrived or two tasks were missed, ONE agent call writes a proposed re-plan. It is only a proposal: the plan and the schedules stay as they are until the owner accepts. */
  private async review(s: ReturnType<DayBrain['load']>, date: string): Promise<void> {
    const now = this.now(); const done = new Set(s.reviewed ?? []); const due = REVIEW_TIMES.filter((r) => r <= hm(now) && !done.has(r))
    if (!due.length) return
    const g = this.d.guard(); if (!g.ok) { this.waiting = g.why; return }
    s.reviewed = [...done, ...due]; this.save(s) // each review time is looked at once, whatever the answer
    const draft = this.draftOf(date); const { missed, open } = this.missedAndOpen(date)
    const reason = replanReason({ missed, critical: this.d.criticalSince?.(Date.parse(draft?.createdAt ?? '') || 0) ?? 0 })
    if (!reason || this.proposalOf(date)) return
    this.running = true
    try {
      const reply = await this.d.ask(s.engine, replanPrompt(modePrompt('goals', PLAN), reason, open.map((x) => x.title)))
      const { text, tasks } = extractPlan(reply)
      if (!tasks.length) throw new Error('The agent did not give a plan.')
      atomicWriteFileSync(this.proposalFile(date), JSON.stringify({ date, createdAt: now.toISOString(), engine: s.engine, reason, text, tasks } satisfies Proposal, null, 2), { mode: 0o600 })
      this.d.record?.({ kind: 'plan', title: `Proposed re-plan (waiting for your OK): ${reason}`, detail: text.slice(0, 1500), source: 'day-brain' })
    } catch (e) { s.lastError = e instanceof Error ? e.message : String(e); this.save(s) }
    finally { this.running = false }
  }

  /** The owner accepts the proposal: it becomes today's plan (a new draft). Nothing is scheduled by this. */
  acceptProposal(): DayBrainState {
    const t = localDate(this.now()); const p = this.proposalOf(t); if (!p) throw new Error('There is no proposed plan.')
    atomicWriteFileSync(this.draftFile(t), JSON.stringify({ date: t, createdAt: this.now().toISOString(), engine: p.engine, text: p.text, tasks: p.tasks } as Draft, null, 2), { mode: 0o600 })
    atomicWriteFileSync(this.proposalFile(t), 'null'); this.d.record?.({ kind: 'plan', title: 'Re-plan accepted by the owner', source: 'owner' }); return this.state()
  }
  dismissProposal(): DayBrainState { const t = localDate(this.now()); try { atomicWriteFileSync(this.proposalFile(t), 'null') } catch { /* nothing to drop */ } return this.state() }

  /** "Cancel today's plan": every open task of today is marked missed with a note; the draft and any proposal are dropped. Nothing is deleted from the journal. */
  cancelToday(): DayBrainState {
    const t = localDate(this.now())
    for (const x of this.missedAndOpen(t).open) this.d.record?.({ kind: 'task', title: x.title, taskId: x.taskId, status: 'missed', detail: 'Cancelled by the owner (today\'s plan was cancelled)', source: 'owner' })
    this.d.record?.({ kind: 'plan', title: 'Today\'s plan was cancelled by the owner', source: 'owner' })
    this.dismissProposal(); return this.discard()
  }

  private async run(s: ReturnType<DayBrain['load']>, date: string): Promise<void> {
    this.running = true; s.lastError = undefined
    try {
      s.runs++; this.save(s)
      const digest = await this.d.ask(s.engine, modePrompt('system', DIGEST))
      this.d.saveDigest(date, digest)
      s.runs++; this.save(s)
      const reply = await this.d.ask(s.engine, modePrompt('goals', PLAN)) // the digest just saved is part of this agent's context
      const { text, tasks } = extractPlan(reply)
      atomicWriteFileSync(this.draftFile(date), JSON.stringify({ date, createdAt: this.now().toISOString(), engine: s.engine, text, tasks } satisfies Draft, null, 2), { mode: 0o600 })
      try { this.d.record?.({ kind: 'plan', title: `Plan drafted by ${s.engine} (${tasks.length} task${tasks.length === 1 ? '' : 's'})`, detail: text.slice(0, 1500), source: 'day-brain' }); tasks.forEach((t, i) => this.d.record?.({ kind: 'task', title: t.title, detail: t.reason, taskId: `${date}-${i + 1}`, source: 'day-brain' })) } catch { /* the journal never blocks the plan */ }
      this.d.log?.(`day brain: draft plan ready (${tasks.length} task(s), ${s.engine})`)
    } catch (e) { s.lastError = e instanceof Error ? e.message : String(e); this.d.log?.(`day brain: could not finish (${s.lastError})`) }
    finally { this.running = false; this.save(s) }
  }
}
