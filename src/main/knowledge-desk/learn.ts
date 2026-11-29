import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { gateItem } from '../../shared/desk'
import { localDay } from '../../shared/report-centre'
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
  guard?: () => { ok: boolean; why: string }
  record?: (e: { kind: 'note'; title: string; detail?: string; source: string }) => void
  now?: () => number
}
export interface LearnResult { personId: string; at: number; read: number; kept: number; byKind: { news: number; important: number; critical: number }; skipped?: string }
interface State { [personId: string]: { lastAt: number; slots: Record<string, string[]>; last?: LearnResult } }

const hm = (t: number): string => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

/** The agent's learning times: at each fixed time it goes through what the scrapers read since the last time, keeps what passes the importance gate and writes one line to Xomni Work. Costs no tokens (rules only). */
export class DeskLearner {
  private running = false
  constructor(private readonly d: LearnDeps) {}
  private now = (): number => (this.d.now ?? Date.now)()
  private load(): State { try { return existsSync(this.d.stateFile) ? (JSON.parse(readFileSync(this.d.stateFile, 'utf8')) as State) : {} } catch { return {} } }
  private save(s: State): void { mkdirSync(dirname(this.d.stateFile), { recursive: true, mode: 0o700 }); atomicWriteFileSync(this.d.stateFile, JSON.stringify(s), { mode: 0o600 }) }
  last(personId: string): LearnResult | null { return this.load()[personId]?.last ?? null }

  /** One learning pass for one profile. */
  async learnNow(personId: string): Promise<LearnResult> {
    const now = this.now(); const s = this.load(); const mine = s[personId] ?? { lastAt: 0, slots: {} }
    const since = Math.max(mine.lastAt, now - 2 * 86_400_000) // the first pass looks back two days, never at everything ever scraped
    const interest = await this.d.interest(personId)
    const res: LearnResult = { personId, at: now, read: 0, kept: 0, byKind: { news: 0, important: 0, critical: 0 } }
    if (!interest.length) res.skipped = 'No goals or roles written yet, so nothing can be judged important.'
    else for (const it of this.d.items(personId, since)) {
      res.read++
      const g = gateItem(it, interest); if (!g.keep) continue
      const a = this.d.store.add(personId, { kind: g.kind, title: it.title, summary: it.snippet, url: it.url, source: it.site, addedBy: 'learning', reason: g.reason, score: g.score, publishedAt: it.publishedAt }, 'learning')
      if (a.ok) { res.kept++; res.byKind[g.kind]++ }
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
