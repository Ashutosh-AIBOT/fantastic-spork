import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DESK_KINDS, cleanDeskItem, type DeskItem, type DeskKind } from '../../shared/desk'
import { isDay } from '../../shared/report-centre'

const SAFE = /^[a-z0-9-]{1,80}$/i
export interface DeskDay { day: string; counts: Record<DeskKind, number> }

/** The Knowledge Desk on disk: one JSONL file per person per local day (`<dir>/<person>/YYYY-MM-DD.jsonl`), append-only; a repeat of the same item is not added twice. Kept for all time. */
export class DeskStore {
  private seen = new Map<string, Set<string>>()
  constructor(private readonly dir: string, private readonly now: () => number = Date.now) {}
  private home = (p: string): string => { if (!SAFE.test(p)) throw new Error('bad person id'); return join(this.dir, p) }
  private ids(p: string): Set<string> {
    let s = this.seen.get(p); if (s) return s
    s = new Set(); for (const d of this.days(p)) for (const i of this.read(p, d)) s.add(i.id)
    this.seen.set(p, s); return s
  }
  read(p: string, day: string): DeskItem[] {
    const f = join(this.home(p), `${day}.jsonl`); if (!isDay(day) || !existsSync(f)) return []
    const out: DeskItem[] = []
    for (const l of readFileSync(f, 'utf8').split('\n')) { if (!l.trim()) continue; try { out.push(JSON.parse(l) as DeskItem) } catch { /* a torn line is skipped */ } }
    return out
  }
  /** Days that have items, newest first. */
  days(p: string): string[] { try { return readdirSync(this.home(p)).map((n) => n.replace(/\.jsonl$/, '')).filter(isDay).sort().reverse() } catch { return [] } }
  history(p: string): DeskDay[] { return this.days(p).map((day) => { const c = { news: 0, important: 0, critical: 0 }; for (const i of this.read(p, day)) c[i.kind]++; return { day, counts: c } }) }
  /** Items of a kind (or all), newest first, from one day or all days. */
  list(p: string, o: { kind?: DeskKind; day?: string; limit?: number } = {}): DeskItem[] {
    const days = o.day ? [o.day] : this.days(p); const out: DeskItem[] = []
    for (const d of days) { for (const i of this.read(p, d).reverse()) if (!o.kind || i.kind === o.kind) out.push(i); if (out.length >= (o.limit ?? 500)) break }
    return out.slice(0, o.limit ?? 500)
  }
  /** Adds one item; returns it, or why it was not added (invalid, or already kept). */
  add(p: string, raw: unknown, by: string): { ok: true; item: DeskItem } | { ok: false; error: string; duplicate?: boolean } {
    const r = cleanDeskItem(raw, this.now(), by); if (!r.ok) return r
    const seen = this.ids(p); if (seen.has(r.item.id)) return { ok: false, error: 'Already kept.', duplicate: true }
    mkdirSync(this.home(p), { recursive: true, mode: 0o700 })
    appendFileSync(join(this.home(p), `${r.item.day}.jsonl`), `${JSON.stringify(r.item)}\n`, { mode: 0o600 })
    seen.add(r.item.id); return r
  }
  /** Items that touch a question's words (important + critical + the last 14 days of news), best first, for an answer to use. */
  relevant(p: string, question: string, max = 5): DeskItem[] {
    const q = new Set(question.toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w.length > 3)); if (!q.size) return []
    const recent = this.days(p).slice(0, 60); const pool: DeskItem[] = []
    for (const d of recent) for (const i of this.read(p, d)) if (i.kind !== 'news' || recent.indexOf(d) < 14) pool.push(i)
    return pool.map((i) => ({ i, n: [...q].filter((w) => `${i.title} ${i.summary}`.toLowerCase().includes(w)).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || b.i.score - a.i.score).slice(0, max).map((x) => x.i)
  }
}
export { DESK_KINDS }
