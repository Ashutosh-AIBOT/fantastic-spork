import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import type { ActivityEvent, ActivityQuery, CardActivitySummary } from '../../shared/card-activity'
import { maskSecrets } from '../../shared/secrets'

const DAY_FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/
const KINDS = new Set(['click', 'dblclick', 'contextmenu', 'key', 'edit', 'dwell', 'open', 'close', 'agent', 'log'])
const LEVEL = /^(L([1-9]|1[0-2])|app)$/

/** A card id as a folder name: safe characters only, never `.`/`..`, at most 120 characters. */
export function cardFolder(cardId: string): string {
  const s = cardId.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120)
  return s === '' || /^\.+$/.test(s) ? '_' : s
}

const clip = (v: unknown, n: number): string | undefined => (typeof v === 'string' && v ? maskSecrets(v).slice(0, n) : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : undefined)

/** Keeps only known fields with sane sizes; masks credentials. Returns null for events that are not valid. */
export function cleanEvent(raw: unknown, now: number): ActivityEvent | null {
  if (!raw || typeof raw !== 'object') return null
  const e = raw as Record<string, unknown>
  if (typeof e.kind !== 'string' || !KINDS.has(e.kind) || typeof e.cardId !== 'string' || !e.cardId || typeof e.level !== 'string' || !LEVEL.test(e.level)) return null
  const t = num(e.t)
  const tg = e.target && typeof e.target === 'object' ? (e.target as Record<string, unknown>) : null
  const target = tg ? Object.fromEntries(Object.entries({ testId: clip(tg.testId, 120), role: clip(tg.role, 40), label: clip(tg.label, 120), text: clip(tg.text, 60), tag: clip(tg.tag, 20) }).filter(([, v]) => v)) : undefined
  return {
    t: t && Math.abs(t - now) < 7 * 86_400_000 ? t : now, kind: e.kind as ActivityEvent['kind'], cardId: e.cardId.slice(0, 200), level: e.level as ActivityEvent['level'],
    ...(target && Object.keys(target).length ? { target } : {}), ...(num(e.x) !== undefined ? { x: num(e.x) } : {}), ...(num(e.y) !== undefined ? { y: num(e.y) } : {}),
    ...(clip(e.key, 40) ? { key: clip(e.key, 40) } : {}), ...(clip(e.detail, 500) ? { detail: clip(e.detail, 500) } : {})
  }
}

const dayOf = (t: number): string => new Date(t).toISOString().slice(0, 10)

/**
 * One append-only JSON-lines file per card per day under `<root>/<card>/<YYYY-MM-DD>.jsonl`.
 * A card's day is capped (`maxDayBytes`); after the cap one marker line is written and the rest is dropped.
 */
export class CardActivityStore {
  constructor(private readonly root: string, private readonly opts: { maxDayBytes?: number; keepDays?: number; now?: () => number } = {}) {}
  get dir(): string { return this.root }
  private get now(): number { return (this.opts.now ?? Date.now)() }
  private get cap(): number { return this.opts.maxDayBytes ?? 20 * 1024 * 1024 }

  /** Stores a batch; returns how many were kept. Invalid events are skipped. */
  append(batch: readonly unknown[]): number {
    const now = this.now
    const byFile = new Map<string, string[]>()
    for (const raw of batch.slice(0, 1000)) {
      const ev = cleanEvent(raw, now)
      if (!ev) continue
      const file = join(this.root, cardFolder(ev.cardId), `${dayOf(ev.t)}.jsonl`)
      byFile.set(file, [...(byFile.get(file) ?? []), JSON.stringify(ev)])
    }
    let kept = 0
    for (const [file, lines] of byFile) {
      const dir = join(file, '..')
      mkdirSync(dir, { recursive: true, mode: 0o700 })
      const size = existsSync(file) ? statSync(file).size : 0
      if (size >= this.cap) continue
      let text = lines.join('\n') + '\n'
      if (size + text.length > this.cap) text = JSON.stringify({ t: now, kind: 'log', cardId: '-', level: 'app', detail: 'daily activity cap reached; later events of this day were dropped' }) + '\n'
      else kept += lines.length
      appendFileSync(file, text, { mode: 0o600 })
    }
    return kept
  }

  /** Events of one card (newest last), one day or all days, optionally only some kinds. */
  read(q: ActivityQuery): ActivityEvent[] {
    const dir = join(this.root, cardFolder(q.cardId))
    if (!existsSync(dir)) return []
    const days = (q.day ? [`${q.day}.jsonl`] : readdirSync(dir).filter((f) => DAY_FILE.test(f)).sort()).filter((f) => existsSync(join(dir, f)))
    const out: ActivityEvent[] = []
    for (const f of days) for (const line of readFileSync(join(dir, f), 'utf8').split('\n')) {
      if (!line) continue
      try { const e = JSON.parse(line) as ActivityEvent; if (!q.kinds || q.kinds.includes(e.kind)) out.push(e) } catch { /* a torn last line after a crash */ }
    }
    return out.slice(-(q.limit ?? 500))
  }

  cards(): CardActivitySummary[] {
    if (!existsSync(this.root)) return []
    return readdirSync(this.root).filter((d) => statSync(join(this.root, d)).isDirectory()).map((d) => {
      const days = readdirSync(join(this.root, d)).map((f) => DAY_FILE.exec(f)?.[1]).filter((x): x is string => !!x).sort()
      const last = days.length ? readFileSync(join(this.root, d, `${days.at(-1)}.jsonl`), 'utf8').trim().split('\n').at(-1) : undefined
      let lastAt: number | null = null; let cardId = d
      try { if (last) { const e = JSON.parse(last) as ActivityEvent; lastAt = e.t; if (e.cardId !== '-') cardId = e.cardId } } catch { /* torn */ }
      const events = days.reduce((n, day) => n + readFileSync(join(this.root, d, `${day}.jsonl`), 'utf8').split('\n').filter(Boolean).length, 0)
      return { cardId, days, lastAt, events }
    }).sort((a, b) => (b.lastAt ?? 0) - (a.lastAt ?? 0))
  }

  /** Deletes day files older than `keepDays` (30) and empty card folders. Returns how many files went. */
  purge(): number {
    if (!existsSync(this.root)) return 0
    const cutoff = dayOf(this.now - (this.opts.keepDays ?? 30) * 86_400_000)
    let gone = 0
    for (const d of readdirSync(this.root)) {
      const dir = join(this.root, d)
      if (!statSync(dir).isDirectory()) continue
      for (const f of readdirSync(dir)) { const m = DAY_FILE.exec(f); if (m && m[1]! < cutoff) { unlinkSync(join(dir, f)); gone++ } }
      if (!readdirSync(dir).length) rmdirSync(dir)
    }
    return gone
  }
}
