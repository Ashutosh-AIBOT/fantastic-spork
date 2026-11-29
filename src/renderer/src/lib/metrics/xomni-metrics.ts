/**
 * What Xomni did, turn by turn (stage F1 of the daily-brain plan): which agent, in which mode, how long, whether it
 * answered. Kept in this app's browser storage (last 90 days, at most 3,000 turns). The Xomni stats page reads it.
 */
export type MetricMode = 'normal' | 'goals' | 'system'
export interface TurnMetric { t: number; cardId: string; mode: MetricMode; engine: string; ms: number; ok: boolean; empty: boolean; chars: number }

const KEY = 'cosmic:xomni-metrics:v1'
const MAX = 3000
const KEEP_MS = 90 * 86_400_000

export const listMetrics = (): TurnMetric[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown; return Array.isArray(v) ? (v as TurnMetric[]) : [] } catch { return [] } }

export function recordTurn(m: TurnMetric): void {
  try {
    const cut = m.t - KEEP_MS
    const list = [...listMetrics().filter((x) => x.t >= cut), m].slice(-MAX)
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch { /* statistics are a convenience */ }
}

/** Times one agent call and records it: a thrown error or `{ ok: false }` counts as failed, empty text as empty. */
export async function measure<T extends { ok: boolean }>(info: { cardId: string; mode: MetricMode; engine: string }, run: () => Promise<T>, textOf: (r: T) => string, now: () => number = Date.now): Promise<T & { ms: number }> {
  const t0 = now()
  try {
    const r = await run()
    const text = r.ok ? textOf(r) : ''
    recordTurn({ ...info, t: t0, ms: now() - t0, ok: r.ok, empty: r.ok && !text.trim(), chars: text.length })
    return { ...r, ms: now() - t0 }
  } catch (e) {
    recordTurn({ ...info, t: t0, ms: now() - t0, ok: false, empty: false, chars: 0 })
    throw e
  }
}

export const dayOf = (t: number): string => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export interface DayStats { day: string; turns: number; ok: number; failed: number; empty: number; avgSec: number; chars: number; byEngine: Record<string, number>; byMode: Record<string, number> }

/** The last `days` days (oldest first, days without turns included as zeros), for one card or all of them. */
export function summarize(list: readonly TurnMetric[], days: number, now = Date.now(), cardId?: string): DayStats[] {
  const out: DayStats[] = []
  for (let i = days - 1; i >= 0; i--) {
    const day = dayOf(now - i * 86_400_000)
    const ts = list.filter((m) => dayOf(m.t) === day && (!cardId || m.cardId === cardId))
    const ok = ts.filter((m) => m.ok && !m.empty).length
    const by = (f: (m: TurnMetric) => string): Record<string, number> => ts.reduce<Record<string, number>>((a, m) => { a[f(m)] = (a[f(m)] ?? 0) + 1; return a }, {})
    out.push({ day, turns: ts.length, ok, failed: ts.filter((m) => !m.ok).length, empty: ts.filter((m) => m.empty).length, avgSec: ts.length ? Math.round((ts.reduce((s, m) => s + m.ms, 0) / ts.length / 1000) * 10) / 10 : 0, chars: ts.reduce((s, m) => s + m.chars, 0), byEngine: by((m) => m.engine), byMode: by((m) => m.mode) })
  }
  return out
}
