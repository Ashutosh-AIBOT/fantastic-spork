import type { LadderState } from '../engine/ladder'
import type { StoreIO } from '../store/latest'
import type { Rung } from '../types'

/** What the reader has learned about one website, so the next read is one request instead of a search. Small JSON, one file per site. */
export interface SiteState {
  /** The feed address that worked (or `noFeed` when the usual places had none, until `checkedAt` + a week). */
  recipe?: { feedUrl?: string; noFeed?: boolean; rung: Rung; learnedAt: number }
  etag?: string; lastModified?: string
  /** Reads in a row (newest first, last 10): did they find something new? */
  history?: boolean[]
  lastNewAt?: number
  /** The adaptive rate: reads a day (1 to 6), and a rest (no reads until this time) for a site that has had nothing new for a long time. */
  times?: number; restUntil?: number
  /** Repair ladder state for failing sites. */
  ladder?: LadderState
}
export interface SiteMemory { get(): Promise<SiteState>; patch(p: Partial<SiteState>): Promise<void> }

const safe = (k: string): string => k.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '_')

export function createStateStore(io: Pick<StoreIO, 'read' | 'write'>) {
  const key = (id: string): string => `state/${safe(id)}.json`
  const get = async (id: string): Promise<SiteState> => { try { return JSON.parse((await io.read(key(id))) ?? '{}') as SiteState } catch { return {} } }
  return {
    get,
    async patch(id: string, p: Partial<SiteState>): Promise<void> { await io.write(key(id), JSON.stringify({ ...(await get(id)), ...p })) },
    memory(id: string): SiteMemory { return { get: () => get(id), patch: (p) => this.patch(id, p) } }
  }
}
export type StateStore = ReturnType<typeof createStateStore>
