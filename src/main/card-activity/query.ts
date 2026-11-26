import { closeSync, existsSync, openSync, readdirSync, readSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { ActivityEvent, CombinedActivityQuery } from '../../shared/card-activity'
import { formatActivityTime, formatPathBreadcrumb } from '../../shared/activity-time'
import { maskSecrets } from '../../shared/secrets'
import { cardFolder } from './store'
import { isInScope } from '../../shared/card-scope'

const DAY_FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/
const MAX_LIMIT = 20_000
const CHUNK_BYTES = 8192

interface LineStream {
  fd: number
  buf: string
  eof: boolean
  head: ActivityEvent | null
}

function nextEvent(s: LineStream): ActivityEvent | null {
  while (true) {
    const nl = s.buf.indexOf('\n')
    if (nl !== -1) {
      const line = s.buf.slice(0, nl).trim()
      s.buf = s.buf.slice(nl + 1)
      if (!line) continue
      try { return JSON.parse(line) as ActivityEvent } catch { continue }
    }
    if (s.eof) {
      const tail = s.buf.trim()
      s.buf = ''
      if (!tail) return null
      try { return JSON.parse(tail) as ActivityEvent } catch { return null }
    }
    const raw = Buffer.allocUnsafe(CHUNK_BYTES)
    const n = readSync(s.fd, raw, 0, CHUNK_BYTES, null)
    if (n <= 0) s.eof = true
    else s.buf += raw.toString('utf8', 0, n)
  }
}

function openStreams(files: string[]): LineStream[] {
  const streams: LineStream[] = []
  for (const file of files) {
    const fd = openSync(file, 'r')
    const s: LineStream = { fd, buf: '', eof: false, head: null }
    s.head = nextEvent(s)
    if (s.head) streams.push(s)
    else closeSync(fd)
  }
  return streams
}

function closeStreams(streams: LineStream[]): void {
  for (const s of streams) { try { closeSync(s.fd) } catch { /* ignore */ } }
}

function matchingFiles(root: string, q: CombinedActivityQuery): { files: string[]; cardSet: Set<string> | null } {
  if (!existsSync(root)) return { files: [], cardSet: null }
  const cardSet = q.cardIds?.length ? new Set(q.cardIds) : null
  const folderSet = cardSet ? new Set([...cardSet].map(cardFolder)) : null
  const files: string[] = []
  for (const d of readdirSync(root)) {
    if (folderSet && !folderSet.has(d)) continue
    const dir = join(root, d)
    if (!statSync(dir).isDirectory()) continue
    for (const f of readdirSync(dir)) {
      const m = DAY_FILE.exec(f)
      if (!m) continue
      const day = m[1]!
      if (q.from && day < q.from) continue
      if (q.to && day > q.to) continue
      files.push(join(dir, f))
    }
  }
  return { files: files.sort(), cardSet }
}

/**
 * Streams per-card daily JSONL files in a k-way time-ordered merge without loading
 * more than one line per file + `limit` events in memory. Keeps the newest `limit` (max 20 000).
 */
export function readCombined(root: string, q: CombinedActivityQuery): ActivityEvent[] {
  const cap = Math.min(Math.max(1, q.limit ?? 500), MAX_LIMIT)
  const levelSet = q.levels?.length ? new Set(q.levels) : null
  const kindSet = q.kinds?.length ? new Set(q.kinds) : null
  // The scope comes over IPC: keep only well-formed segments; a malformed scope matches nothing rather than everything.
  const scope = q.scope === undefined ? null : Array.isArray(q.scope) ? q.scope.filter((x) => x && typeof x.id === 'string') : []
  const { files, cardSet } = matchingFiles(root, q)
  if (!files.length) return []

  const streams = openStreams(files)
  const out: ActivityEvent[] = []
  try {
    while (streams.length > 0) {
      let minIdx = 0
      for (let i = 1; i < streams.length; i++) {
        if (streams[i]!.head!.t < streams[minIdx]!.head!.t) minIdx = i
      }
      const s = streams[minIdx]!
      const ev = s.head!
      s.head = nextEvent(s)
      if (!s.head) {
        try { closeSync(s.fd) } catch { /* ignore */ }
        streams.splice(minIdx, 1)
      }
      if (cardSet && !cardSet.has(ev.cardId)) continue
      if (levelSet && !levelSet.has(ev.level)) continue
      if (kindSet && !kindSet.has(ev.kind)) continue
      if (scope && !(scope.length && ev.path && isInScope(scope, ev.path))) continue
      out.push(ev)
      if (out.length > cap * 2) out.splice(0, out.length - cap)
    }
  } finally {
    closeStreams(streams)
  }
  return out.length > cap ? out.slice(-cap) : out
}

function csvCell(v: string): string {
  const masked = maskSecrets(v)
  return /[",\n\r]/.test(masked) ? `"${masked.replace(/"/g, '""')}"` : masked
}

function formatTarget(t: ActivityEvent['target']): string {
  if (!t) return ''
  return t.label || t.text || t.testId || t.role || t.tag || ''
}

/** Exports a combined activity query as JSONL or RFC-4180 CSV with secrets masked. */
export function exportCombined(root: string, q: CombinedActivityQuery, format: 'jsonl' | 'csv'): string {
  const events = readCombined(root, q)
  if (format === 'jsonl') return events.map((e) => maskSecrets(JSON.stringify(e))).join('\n')
  const header = 'time_local,time_utc,skew_ms,path,level,card,kind,method,outcome,duration_ms,error,detail'
  const rows = events.map((e) => {
    const ft = formatActivityTime(e.t, e.skewMs, e.tz, e.tzOffsetMin)
    const method = e.source?.method ?? formatTarget(e.target)
    return [
      ft.timeText,
      ft.timeUtc,
      e.skewMs !== undefined && e.skewMs !== null ? String(e.skewMs) : '',
      formatPathBreadcrumb(e.path),
      e.level,
      e.cardId,
      e.kind,
      method,
      e.outcome ?? '',
      e.durationMs !== undefined ? String(e.durationMs) : '',
      e.error ? `${e.error.name}: ${e.error.message}` : '',
      e.detail ?? ''
    ].map(csvCell).join(',')
  })
  return [header, ...rows].join('\n')
}
