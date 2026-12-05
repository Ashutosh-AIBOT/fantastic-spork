import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, statSync, unlinkSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type {
  ActivityErrorInfo,
  ActivityEvent,
  ActivityPathSegment,
  ActivityQuery,
  ActivitySource,
  CardActivitySummary
} from '../../shared/card-activity'
import type { CardLevelId } from '../../shared/card-levels'
import { maskSecrets } from '../../shared/secrets'
import { atomicWriteFileSync } from '../storage/atomic-write'

const DAY_FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/
const KINDS = new Set(['click', 'dblclick', 'contextmenu', 'key', 'edit', 'dwell', 'open', 'close', 'agent', 'log', 'error'])
const LEVEL = /^(L([1-9]|1[0-2])|app)$/
const SOURCE_LAYERS = new Set(['ui', 'main', 'agent', 'scanner', 'vault'])
const OUTCOMES = new Set(['ok', 'warn', 'error'])

/** A card id as a folder name: safe characters only, never `.`/`..`, at most 120 characters. */
export function cardFolder(cardId: string): string {
  const s = cardId.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120)
  return s === '' || /^\.+$/.test(s) ? '_' : s
}

const clip = (v: unknown, n: number): string | undefined => (typeof v === 'string' && v ? maskSecrets(v).slice(0, n) : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : undefined)

export function sanitizeErrorStack(stack: unknown): string | undefined {
  if (typeof stack !== 'string' || !stack) return undefined
  const home = homedir()
  const homeRe = /(?:\/(?:home|Users)\/[^/\s:)"']+|C:\\Users\\[^\\\s:)"']+)/g
  const lines = stack.split('\n').slice(0, 9).map((l) => (home ? l.split(home).join('~') : l).replace(homeRe, '~'))
  return maskSecrets(lines.join('\n')).slice(0, 1500)
}

function cleanPath(raw: unknown): ActivityPathSegment[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined
  const out: ActivityPathSegment[] = []
  for (const seg of raw.slice(0, 12)) {
    if (!seg || typeof seg !== 'object') continue
    const s = seg as Record<string, unknown>
    if (typeof s.level !== 'string' || !/^L([1-9]|1[0-2])$/.test(s.level) || typeof s.id !== 'string' || !s.id) continue
    const name = clip(s.name, 80)
    out.push({ level: s.level as CardLevelId, id: s.id.slice(0, 120), ...(name ? { name } : {}) })
  }
  return out.length > 0 ? out : undefined
}

function cleanSource(raw: unknown): ActivitySource | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const s = raw as Record<string, unknown>
  if (typeof s.layer !== 'string' || !SOURCE_LAYERS.has(s.layer)) return undefined
  const method = clip(s.method, 160)
  return method ? { layer: s.layer as ActivitySource['layer'], method } : undefined
}

function cleanError(raw: unknown): ActivityErrorInfo | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const e = raw as Record<string, unknown>
  const name = clip(e.name, 80) ?? 'Error'
  const message = clip(e.message, 500) ?? 'Unknown error'
  const code = clip(e.code, 40)
  const stack = sanitizeErrorStack(e.stack)
  return { name, message, ...(code ? { code } : {}), ...(stack ? { stack } : {}) }
}

/** Keeps only known fields with sane sizes; masks credentials. Returns null for events that are not valid. */
export function cleanEvent(raw: unknown, now: number): ActivityEvent | null {
  if (!raw || typeof raw !== 'object') return null
  const e = raw as Record<string, unknown>
  if (typeof e.kind !== 'string' || !KINDS.has(e.kind) || typeof e.cardId !== 'string' || !e.cardId || typeof e.level !== 'string' || !LEVEL.test(e.level)) return null
  const t = num(e.t)
  const tg = e.target && typeof e.target === 'object' ? (e.target as Record<string, unknown>) : null
  const target = tg ? Object.fromEntries(Object.entries({ testId: clip(tg.testId, 120), role: clip(tg.role, 40), label: clip(tg.label, 120), text: clip(tg.text, 60), tag: clip(tg.tag, 20) }).filter(([, v]) => v)) : undefined
  const path = cleanPath(e.path)
  const source = cleanSource(e.source)
  const error = cleanError(e.error)
  const tz = clip(e.tz, 64)
  const tzOffsetMin = num(e.tzOffsetMin)
  const skewMs = e.skewMs === null ? null : num(e.skewMs)
  const outcome = typeof e.outcome === 'string' && OUTCOMES.has(e.outcome) ? (e.outcome as ActivityEvent['outcome']) : undefined
  const durationMs = num(e.durationMs)
  return {
    t: t && Math.abs(t - now) < 7 * 86_400_000 ? t : now,
    ...(tz ? { tz } : {}),
    ...(tzOffsetMin !== undefined ? { tzOffsetMin } : {}),
    ...(skewMs !== undefined ? { skewMs } : {}),
    kind: e.kind as ActivityEvent['kind'],
    cardId: e.cardId.slice(0, 200),
    level: e.level as ActivityEvent['level'],
    ...(path ? { path } : {}),
    ...(source ? { source } : {}),
    ...(outcome ? { outcome } : {}),
    ...(durationMs !== undefined ? { durationMs } : {}),
    ...(error ? { error } : {}),
    ...(target && Object.keys(target).length ? { target } : {}),
    ...(num(e.x) !== undefined ? { x: num(e.x) } : {}),
    ...(num(e.y) !== undefined ? { y: num(e.y) } : {}),
    ...(clip(e.key, 40) ? { key: clip(e.key, 40) } : {}),
    ...(clip(e.detail, 500) ? { detail: clip(e.detail, 500) } : {})
  }
}

/** The day of an event in the owner's own time zone (a file per local day, so "today" on a page is today's file). Files written before this change are keyed by UTC day and still read. */
const dayOf = (t: number): string => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/**
 * One append-only JSON-lines file per card per day under `<root>/<card>/<YYYY-MM-DD>.jsonl`.
 * A card's day is capped (`maxDayBytes`); after the cap one marker line is written and the rest is dropped.
 */
export class CardActivityStore {
  constructor(
    private readonly root: string,
    private readonly opts: {
      maxDayBytes?: number
      keepDays?: number
      now?: () => number
      skewMs?: () => number | null
      onAppend?: (events: ActivityEvent[]) => void
    } = {}
  ) {}
  get dir(): string { return this.root }
  private get now(): number { return (this.opts.now ?? Date.now)() }
  private get cap(): number { return this.opts.maxDayBytes ?? 20 * 1024 * 1024 }

  private readSavedPath(folder: string): ActivityPathSegment[] | null {
    const file = join(this.root, folder, 'path.json')
    if (!existsSync(file)) return null
    try {
      return cleanPath(JSON.parse(readFileSync(file, 'utf8'))) ?? null
    } catch {
      return null
    }
  }

  /** The hierarchy path last seen for a card (from its events), or null when it never logged one. Never invented. */
  pathOf(cardId: string): ActivityPathSegment[] | null {
    return this.readSavedPath(cardFolder(cardId))
  }

  /** Persists a card's hierarchy path (`path.json`) immediately so scope checks work before any UI event is logged. */
  savePath(cardId: string, path: ActivityPathSegment[]): void {
    const cleaned = cleanPath(path)
    if (cleaned) this.saveCardPath(cardFolder(cardId), cleaned)
  }

  private saveCardPath(folder: string, path: ActivityPathSegment[]): void {
    const dir = join(this.root, folder)
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    atomicWriteFileSync(join(dir, 'path.json'), JSON.stringify(path), { mode: 0o600 })
  }

  /** Stores a batch; returns how many were kept. Invalid events are skipped. */
  append(batch: readonly unknown[]): number {
    const now = this.now
    const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    const byFile = new Map<string, string[]>()
    const appended: ActivityEvent[] = []
    for (const raw of batch.slice(0, 1000)) {
      const ev = cleanEvent(raw, now)
      if (!ev) continue
      const folder = cardFolder(ev.cardId)
      if (ev.path && ev.path.length > 0) {
        this.saveCardPath(folder, ev.path)
      } else {
        const saved = this.readSavedPath(folder)
        if (saved) ev.path = saved
        else if (ev.level !== 'app') ev.path = [{ level: ev.level, id: ev.cardId }]
      }
      if (!ev.tz) ev.tz = localTz
      if (ev.tzOffsetMin === undefined) ev.tzOffsetMin = -new Date(ev.t).getTimezoneOffset()
      if (ev.skewMs === undefined && this.opts.skewMs) ev.skewMs = this.opts.skewMs()
      const file = join(this.root, folder, `${dayOf(ev.t)}.jsonl`)
      byFile.set(file, [...(byFile.get(file) ?? []), JSON.stringify(ev)])
      appended.push(ev)
    }
    let kept = 0
    for (const [file, lines] of byFile) {
      const dir = join(file, '..')
      mkdirSync(dir, { recursive: true, mode: 0o700 })
      const size = existsSync(file) ? statSync(file).size : 0
      if (size >= this.cap) continue
      if (size > 0 && readFileSync(file, 'utf8').includes('daily activity cap reached')) continue
      let text = lines.join('\n') + '\n'
      if (size + text.length > this.cap) text = JSON.stringify({ t: now, kind: 'log', cardId: '-', level: 'app', detail: 'daily activity cap reached; later events of this day were dropped' }) + '\n'
      else kept += lines.length
      appendFileSync(file, text, { mode: 0o600 })
    }
    if (kept > 0) this.opts.onAppend?.(appended)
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
      try {
        const e = JSON.parse(line) as ActivityEvent
        // Different card ids can sanitize to the same on-disk folder (cardFolder replaces ':'/' '/etc. with '_'
        // alike) — re-check the event's own cardId so a folder collision never leaks another card's events.
        if (e.cardId !== q.cardId) continue
        if (!q.kinds || q.kinds.includes(e.kind)) out.push(e)
      } catch { /* a torn last line after a crash */ }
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
