import type { RunRecord } from '../health'
import type { StoreIO } from '../store/latest'
import type { Health, Rung } from '../types'
import type { LadderState } from './ladder'

export interface StatsLadder { kind: LadderState['kind']; reason: string; round?: number; by?: string }

/** The few numbers a dashboard needs about one website, kept apart from its items so thousands of sites can be counted without reading them. */
export interface SiteStats {
  total: number
  /** New items found on the days counted from today: index 0 is today, 6 is six days ago. */
  new7d: number[]
  /** The local day (YYYY-MM-DD) `new7d[0]` is about. */
  day: string
  lastNewAt: number | null; lastRunAt: number | null; rung: Rung | null; health: Health
  ladder?: StatsLadder
}
export const emptyStats = (day: string): SiteStats => ({ total: 0, new7d: [0, 0, 0, 0, 0, 0, 0], day, lastNewAt: null, lastRunAt: null, rung: null, health: 'degraded' })

const dayKey = (t: number): string => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const daysBetween = (from: string, to: string): number => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000)

/** The numbers after one more run: the day columns slide when days have passed, today's count grows by what was new. */
export function nextStats(prev: SiteStats | null, run: RunRecord, total: number, health: Health, ladder?: StatsLadder): SiteStats {
  const today = dayKey(run.at); const base = prev ?? emptyStats(today)
  const slide = Math.max(0, Math.min(7, daysBetween(base.day, today)))
  const days = [...Array<number>(slide).fill(0), ...base.new7d].slice(0, 7)
  days[0] += run.newItems
  return { total, new7d: days, day: today, lastNewAt: run.newItems > 0 ? run.at : base.lastNewAt, lastRunAt: run.at, rung: run.rung ?? base.rung, health, ...(ladder ? { ladder } : {}) }
}
/** The same numbers read on a later day (the columns slide even when nothing ran). */
export const statsToday = (s: SiteStats, now: number): SiteStats => { const slide = Math.max(0, Math.min(7, daysBetween(s.day, dayKey(now)))); return slide === 0 ? s : { ...s, new7d: [...Array<number>(slide).fill(0), ...s.new7d].slice(0, 7), day: dayKey(now) } }

const safe = (k: string): string => k.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '_')
export function createStatsStore(io: Pick<StoreIO, 'read' | 'write'>) {
  const key = (id: string): string => `stats/${safe(id)}.json`
  return {
    async get(id: string): Promise<SiteStats | null> { try { const t = await io.read(key(id)); return t ? (JSON.parse(t) as SiteStats) : null } catch { return null } },
    async record(id: string, run: RunRecord, total: number, health: Health, ladder?: StatsLadder): Promise<SiteStats> {
      const next = nextStats(await this.get(id), run, total, health, ladder); await io.write(key(id), JSON.stringify(next)); return next
    },
    /** The stats of many sites, one read each (a site never read has none). */
    async many(ids: readonly string[], now: number): Promise<Record<string, SiteStats>> {
      const out: Record<string, SiteStats> = {}
      for (let i = 0; i < ids.length; i += 50) await Promise.all(ids.slice(i, i + 50).map(async (id) => { const s = await this.get(id); if (s) out[id] = statsToday(s, now) }))
      return out
    }
  }
}
export type StatsStore = ReturnType<typeof createStatsStore>
