import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { extractPlan, type PlanTask } from '../../shared/day-plan'
import { modePrompt, QUICK } from '../../shared/chat-prompts'

/**
 * The day brain (docs/superpowers/specs/2026-11-29-xomni-daily-brain-design.md): when switched on, once a day at the chosen time
 * (or at the next check after the laptop wakes) an agent reads the scraped news and drafts today's plan. It only WRITES drafts:
 * the digest file and a plan draft. Nothing is scheduled, run or changed until the owner opens the draft and clicks.
 * Off by default. A daily budget counts agent runs (the agents do not report tokens); a busy laptop (battery, CPU, memory) waits.
 */
export type DayEngine = 'hermes' | 'agy' | 'claude' | 'openclaw'
export interface Draft { date: string; createdAt: string; engine: DayEngine; text: string; tasks: PlanTask[] }
export interface DayBrainState { enabled: boolean; time: string; engine: DayEngine; maxRunsPerDay: number; date: string; runs: number; running: boolean; waiting?: string; lastError?: string; draft: Draft | null }
export interface DayBrainDeps { dir: string; ask: (engine: DayEngine, message: string) => Promise<string>; saveDigest: (date: string, text: string) => void; guard: () => { ok: boolean; why: string }; now?: () => Date; log?: (detail: string) => void; /** The Report Centre's journal: today's plan and its tasks. */ record?: (e: { kind: 'plan' | 'task'; title: string; detail?: string; taskId?: string; source: string }) => void }

const DIGEST = QUICK.system.find((q) => q.id === 'digest')!.text
const PLAN = QUICK.goals.find((q) => q.id === 'plan-day')!.text
const localDate = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const hm = (d: Date): string => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
const DEFAULT: Omit<DayBrainState, 'draft' | 'running'> = { enabled: false, time: '08:00', engine: 'hermes', maxRunsPerDay: 2, date: '', runs: 0 }

export class DayBrain {
  private running = false
  private waiting: string | undefined
  constructor(private readonly d: DayBrainDeps) {}
  private now = (): Date => this.d.now?.() ?? new Date()
  private get file(): string { return join(this.d.dir, 'state.json') }
  private load(): typeof DEFAULT & { lastError?: string } { try { return existsSync(this.file) ? { ...DEFAULT, ...(JSON.parse(readFileSync(this.file, 'utf8')) as object) } : { ...DEFAULT } } catch { return { ...DEFAULT } } }
  private save(s: ReturnType<DayBrain['load']>): void { mkdirSync(this.d.dir, { recursive: true, mode: 0o700 }); atomicWriteFileSync(this.file, JSON.stringify(s, null, 2), { mode: 0o600 }) }
  private draftFile = (date: string): string => join(this.d.dir, `draft-${date}.json`)
  private draftOf(date: string): Draft | null { try { return existsSync(this.draftFile(date)) ? (JSON.parse(readFileSync(this.draftFile(date), 'utf8')) as Draft) : null } catch { return null } }
  /** A new day starts with a fresh run count. */
  private today(s: ReturnType<DayBrain['load']>): string { const t = localDate(this.now()); if (s.date !== t) { s.date = t; s.runs = 0; s.lastError = undefined } return t }

  state(): DayBrainState {
    const s = this.load(); const t = this.today(s)
    return { ...s, running: this.running, waiting: this.waiting, draft: this.draftOf(t) }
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
