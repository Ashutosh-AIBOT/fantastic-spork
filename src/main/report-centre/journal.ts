import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { cleanWorkEvent, isDay, localDay, type WorkEvent } from '../../shared/report-centre'

const MAX_DAY_BYTES = 2_000_000
const KEEP_DAYS = 90

/** The work journal: one JSONL file per day under `dir`, append-only. Only main writes it; agents go through `record`. */
export class WorkJournal {
  constructor(private readonly dir: string, private readonly now: () => number = Date.now, private readonly defaults = { cardId: 'app', source: 'agent' }) {}
  private file = (day: string): string => join(this.dir, `${day}.jsonl`)

  /** Validates and appends one event; returns it, or the reason it was refused. */
  record(raw: unknown, source?: string): { ok: true; event: WorkEvent } | { ok: false; error: string } {
    const r = cleanWorkEvent(raw, this.now(), { ...this.defaults, ...(source ? { source } : {}) })
    if (!r.ok) return r
    mkdirSync(this.dir, { recursive: true, mode: 0o700 })
    const f = this.file(localDay(r.event.t))
    if (existsSync(f) && statSync(f).size > MAX_DAY_BYTES) return { ok: false, error: 'Today\'s journal is full (2 MB). Tell the owner.' }
    appendFileSync(f, `${JSON.stringify(r.event)}\n`, { mode: 0o600 })
    return r
  }

  readDay(day: string): WorkEvent[] {
    if (!isDay(day) || !existsSync(this.file(day))) return []
    const out: WorkEvent[] = []
    for (const line of readFileSync(this.file(day), 'utf8').split('\n')) {
      if (!line.trim()) continue
      try { out.push(JSON.parse(line) as WorkEvent) } catch { /* a torn last line is skipped, never fatal */ }
    }
    return out
  }

  /** Days that have a journal, newest first. */
  listDays(): string[] {
    try { return readdirSync(this.dir).map((n) => n.replace(/\.jsonl$/, '')).filter(isDay).sort().reverse() } catch { return [] }
  }

  /** Events of the last `days` days (for goal changes). */
  recent(days: number): WorkEvent[] { return this.listDays().slice(0, days).flatMap((d) => this.readDay(d)) }

  /** Drops days older than 90, after folding each into a one-line weekly summary file. Returns how many days were removed. */
  prune(): number {
    const cut = localDay(this.now() - KEEP_DAYS * 86_400_000)
    let n = 0
    for (const d of this.listDays().filter((x) => x < cut)) {
      const evs = this.readDay(d)
      const line = JSON.stringify({ day: d, events: evs.length, tasksDone: evs.filter((e) => e.kind === 'task' && e.status === 'done').length })
      try { appendFileSync(join(this.dir, 'summary.jsonl'), `${line}\n`, { mode: 0o600 }); unlinkSync(this.file(d)); n++ } catch { /* keep the day if it cannot be folded */ }
    }
    return n
  }
}
