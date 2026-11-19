import type { RunRecord } from '../health'
import { nextRunAfter, type Schedule } from '../schedule/plan'
import type { SiteSummaryRecord } from '../types'
import { readerNeed, type ReaderNeed } from './candidates'

export interface PoolDeps { pool: readonly SiteSummaryRecord[]; on: (id: string) => boolean; runs: (id: string) => Promise<RunRecord[]>; plan: (id: string) => Schedule; now: () => number }

/** Two read-only views of the websites that are on: which would do better with a reader of their own, and the next reads of the schedule machine. */
export function poolViews(d: PoolDeps) {
  return {
    async candidates(): Promise<Array<{ id: string; name: string; host: string; url: string; domain: number | null } & ReaderNeed>> {
      const out = []
      for (const s of d.pool) { if (!d.on(s.id)) continue; const n = readerNeed(await d.runs(s.id)); if (n) out.push({ id: s.id, name: s.name, host: s.host, url: s.url, domain: s.domain, ...n }) }
      return out
    },
    /** The next reads of every website that is on, soonest first (a never-read site is due now). */
    async upcoming(limit = 20): Promise<Array<{ id: string; name: string; at: number }>> {
      const t = d.now(); const out: Array<{ id: string; name: string; at: number }> = []
      for (const s of d.pool) { if (!d.on(s.id)) continue; const last = (await d.runs(s.id))[0]?.at; out.push({ id: s.id, name: s.name, at: last === undefined ? t : nextRunAfter(s.id, d.plan(s.id), last) }) }
      return out.sort((a, b) => a.at - b.at).slice(0, Math.max(1, Math.min(200, limit)))
    }
  }
}
