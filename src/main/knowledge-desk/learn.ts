import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { gateItem } from '../../shared/desk'
import { localDay } from '../../shared/report-centre'
import { AGENT_MAX, approxTokens, parseVerdicts, promptOf, type AgentOutcome } from './agent-step'
import type { DeskStore } from './store'

export interface ScrapedItem { site: string; title: string; snippet: string; url: string; fetchedAt: number; publishedAt?: number }
export interface LearnDeps {
  store: DeskStore
  stateFile: string
  /** Profiles that have at least one family switched on (or a grant). */
  people: () => string[]
  /** The learning times of a profile (HH:MM). */
  times: (personId: string) => string[]
  /** Items of the sites this profile may read (jobs excluded: they go to Best jobs) that were read after `since`. */
  items: (personId: string, since: number) => ScrapedItem[]
  interest: (personId: string) => Promise<string[]>
  /** The optional agent step: one call for the best candidates, inside the profile's daily token budget. Absent or `on` false = rules only, zero calls. */
  agent?: { on: (personId: string) => boolean; budget: (personId: string) => number; ask: (prompt: string) => Promise<string> }
  guard?: () => { ok: boolean; why: string }
  record?: (e: { kind: 'note'; title: string; detail?: string; source: string }) => void
  now?: () => number
}
export interface LearnResult { personId: string; at: number; read: number; kept: number; byKind: { news: number; important: number; critical: number }; skipped?: string; agent?: AgentOutcome; tokens?: number }
interface State { [personId: string]: { lastAt: number; slots: Record<string, string[]>; last?: LearnResult; tokens?: { day: string; n: number } } }

const hm = (t: number): string => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

/** The agent's learning times: at each fixed time it goes through what the scrapers read since the last time, keeps what passes the importance gate and writes one line to Xomni Work. Costs no tokens (rules only). */
export class DeskLearner {
  private running = false
  constructor(private readonly d: LearnDeps) {}
  private now = (): number => (this.d.now ?? Date.now)()
  private load(): State { try { return existsSync(this.d.stateFile) ? (JSON.parse(readFileSync(this.d.stateFile, 'utf8')) as State) : {} } catch { return {} } }
  private save(s: State): void { mkdirSync(dirname(this.d.stateFile), { recursive: true, mode: 0o700 }); atomicWriteFileSync(this.d.stateFile, JSON.stringify(s), { mode: 0o600 }) }
  last(personId: string): LearnResult | null { return this.load()[personId]?.last ?? null }
  /** Tokens the agent step has used today (about, four characters each). */
  tokensToday(personId: string): number { const t = this.load()[personId]?.tokens; return t && t.day === localDay(this.now()) ? t.n : 0 }

  /** One learning pass for one profile. */
  async learnNow(personId: string): Promise<LearnResult> {
    const now = this.now(); const s = this.load(); const mine = s[personId] ?? { lastAt: 0, slots: {} }
    const since = Math.max(mine.lastAt, now - 2 * 86_400_000) // the first pass looks back two days, never at everything ever scraped
    const interest = await this.d.interest(personId)
    const res: LearnResult = { personId, at: now, read: 0, kept: 0, byKind: { news: 0, important: 0, critical: 0 } }
    if (!interest.length) res.skipped = 'No goals or roles written yet, so nothing can be judged important.'
    else {
      let cands: Array<{ it: ScrapedItem; g: ReturnType<typeof gateItem> }> = []
      for (const it of this.d.items(personId, since)) { res.read++; const g = gateItem(it, interest); if (g.keep) cands.push({ it, g }) }
      cands.sort((a, b) => b.g.score - a.g.score)
      const day = localDay(now); let used = mine.tokens?.day === day ? mine.tokens.n : 0
      res.agent = 'off'; res.tokens = 0
      if (this.d.agent?.on(personId) && cands.length) {
        const top = cands.slice(0, AGENT_MAX); const prompt = promptOf(top.map((c) => ({ title: c.it.title, snippet: c.it.snippet, kind: c.g.kind, reason: c.g.reason })), interest)
        if (used + approxTokens(prompt) > this.d.agent.budget(personId)) res.agent = 'budget'
        else {
          try {
            const reply = await this.d.agent.ask(prompt); const spent = approxTokens(prompt) + approxTokens(reply); used += spent; res.tokens = spent
            const v = parseVerdicts(reply, top.length)
            if (!v) res.agent = 'invalid'
            else { res.agent = 'used'; const drop = new Set<number>(); for (const x of v) { const c = top[x.i]!; if (x.kind === 'drop') drop.add(x.i); else { if (x.kind) c.g = { ...c.g, kind: x.kind }; if (x.why) c.g = { ...c.g, reason: x.why } } }; cands = [...top.filter((_, i) => !drop.has(i)), ...cands.slice(AGENT_MAX)] }
          } catch { res.agent = 'error' }
        }
        mine.tokens = { day, n: used }
      }
      for (const { it, g } of cands) {
        const a = this.d.store.add(personId, { kind: g.kind, title: it.title, summary: it.snippet, url: it.url, source: it.site, addedBy: 'learning', reason: g.reason, score: g.score, publishedAt: it.publishedAt }, 'learning')
        if (a.ok) { res.kept++; res.byKind[g.kind]++ }
      }
    }
    s[personId] = { ...mine, lastAt: now, last: res }; this.save(s)
    if (!res.skipped) this.d.record?.({ kind: 'note', title: `Learning ${hm(now)}: read ${res.read} items, kept ${res.kept}`, detail: `${res.byKind.important} important, ${res.byKind.critical} critical, ${res.byKind.news} news`, source: 'knowledge-desk' })
    return res
  }

  /** Called every few minutes: runs a profile's pass when a learning time has come that has not run today (once, even if several passed while the laptop slept). */
  async tick(): Promise<LearnResult[]> {
    if (this.running) return []
    const g = this.d.guard?.(); if (g && !g.ok) return []
    this.running = true; const out: LearnResult[] = []
    try {
      const now = this.now(); const today = localDay(now); const cur = hm(now)
      for (const p of this.d.people()) {
        const s = this.load(); const done = s[p]?.slots[today] ?? []
        const due = this.d.times(p).filter((t) => t <= cur && !done.includes(t))
        if (!due.length) continue
        const r = await this.learnNow(p); out.push(r)
        const s2 = this.load(); s2[p] = { ...s2[p]!, slots: { [today]: [...new Set([...done, ...due])] } }; this.save(s2) // old days are dropped: only today's slots matter
      }
    } finally { this.running = false }
    return out
  }
}
