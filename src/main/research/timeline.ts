import { formatIst, formatIstDate } from '../../shared/ist-time'
import type { TimelineEntry } from '../../shared/research'
import type { Observation } from './actions'

const hostOf = (u?: string): string => { try { return u ? new URL(u).hostname.replace(/^www\./, '') : '' } catch { return '' } }
/**
 * The model's Timeline answer is lines `YYYY-MM-DD | what happened [n]` (`unknown` when no date). Each line becomes an entry tied to the
 * observation it cites: its source, link, the date the source gives and when we read it. Sorted by event date; undated ones go last.
 * A line that cites no real observation is dropped.
 */
export function buildTimeline(obs: readonly Observation[], draft: string): TimelineEntry[] {
  const byId = new Map(obs.map((o) => [o.id, o])); const out: TimelineEntry[] = []
  for (const line of draft.split('\n')) {
    const m = /^\s*[-*]?\s*(\d{4}-\d{2}-\d{2}|unknown)\s*\|\s*(.+?)\s*$/i.exec(line); if (!m) continue
    const ids = [...m[2]!.matchAll(/\[(\d+)\]/g)].map((x) => Number(x[1])).filter((n) => byId.has(n)); if (!ids.length) continue
    const src = byId.get(ids[0]!)!; const at = /^unknown$/i.test(m[1]!) ? NaN : Date.parse(`${m[1]}T00:00:00+05:30`)
    out.push({ dateLabel: Number.isFinite(at) ? formatIstDate(at) : 'date unknown', eventAt: Number.isFinite(at) ? at : null, event: m[2]!.replace(/\s*\[\d+\]/g, '').trim(), source: hostOf(src.url) || src.kind, url: src.url ?? '', sourceDate: src.sourceDate ?? null, fetchedAt: src.fetchedAt })
  }
  return out.map((e, i) => ({ e, i })).sort((a, b) => (a.e.eventAt ?? Infinity) - (b.e.eventAt ?? Infinity) || a.i - b.i).map((x) => x.e)
}
/** The timeline as readable text (also what plain-text callers such as MCP receive). */
export const timelineText = (t: readonly TimelineEntry[]): string => t.map((e) => `- ${e.dateLabel} — ${e.event} (${e.source}${e.url ? ` · ${e.url}` : ''}${e.sourceDate ? ` · source date ${formatIstDate(e.sourceDate)}` : ''} · read ${formatIst(e.fetchedAt)})`).join('\n')
