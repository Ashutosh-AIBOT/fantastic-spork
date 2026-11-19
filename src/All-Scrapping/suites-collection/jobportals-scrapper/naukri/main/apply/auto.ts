import type { NaukriSettings, NaukriState } from '../../../../../../shared/ipc-contract'
import { inQuietHours, nextGapMs, pickRound } from './plan'

export interface AutoDeps {
  state: () => Promise<NaukriState>
  years: () => Promise<number>
  room: (key: string) => Promise<{ today: number; lastHour: number; alreadyApplied: boolean; settings: NaukriSettings }>
  /** The whole apply for one job (open, press, answer, read the result). Never throws; says what happened. */
  applyOne: (key: string) => Promise<{ state: string; detail: string }>
  io: { read: (key: string) => Promise<string | null>; write: (key: string, text: string) => Promise<void> }
  now?: () => number
  rand?: () => number
  onChange?: () => void
}
export interface AutoStatus { queue: string[]; nextAt: string | null; lastRoundAt: string | null; stopped: string | null }
type Stored = { queue: string[]; nextAt: number | null; lastRoundAt: number | null; tried: string[]; stopped: string | null }
export type AutoStep = 'off' | 'stopped' | 'quiet' | 'idle' | 'round' | 'limit' | 'waiting' | 'tried'

const FILE = 'naukri/auto.json'
const STOP_ON = new Set(['check', 'login-needed'])

/**
 * Auto mode: every round it picks the best jobs, then applies to them one by one with a random gap between (never more than the hourly and daily limits,
 * never in quiet hours). A check or a lost sign-in stops everything until the person starts it again. One `tick` does at most one application.
 */
export function createAutoRunner(d: AutoDeps) {
  const now = d.now ?? Date.now; const rand = d.rand ?? Math.random
  let mem: Stored | null = null
  const load = async (): Promise<Stored> => { if (!mem) { try { mem = JSON.parse((await d.io.read(FILE)) ?? '') as Stored } catch { mem = { queue: [], nextAt: null, lastRoundAt: null, tried: [], stopped: null } } } return mem }
  const save = async (s: Stored): Promise<Stored> => { mem = s; await d.io.write(FILE, JSON.stringify(s)); d.onChange?.(); return s }
  return {
    async status(): Promise<AutoStatus> { const s = await load(); const iso = (t: number | null): string | null => (t ? new Date(t).toISOString() : null); return { queue: s.queue, nextAt: iso(s.nextAt), lastRoundAt: iso(s.lastRoundAt), stopped: s.stopped } },
    /** Start again after a stop, or after the person switched auto mode on. */
    async reset(): Promise<void> { const s = await load(); await save({ ...s, stopped: null, queue: [], nextAt: null, lastRoundAt: null }) },
    async tick(): Promise<AutoStep> {
      const st = await d.state(); const c = st.settings; let s = await load(); const t = now()
      if (!c.autoApply || !c.applyEnabled) return 'off'
      if (s.stopped) return 'stopped'
      if (inQuietHours(c, new Date(t).getHours())) return 'quiet'
      if (s.queue.length === 0) {
        if (s.lastRoundAt !== null && t - s.lastRoundAt < c.roundEveryMinutes * 60_000) return 'idle'
        const picks = pickRound(st, await d.years(), new Set(s.tried), c)
        s = await save({ ...s, queue: picks.map((j) => j.key), lastRoundAt: t, nextAt: t }); return picks.length ? 'round' : 'idle'
      }
      if (s.nextAt !== null && t < s.nextAt) return 'waiting'
      const key = s.queue[0]; const room = await d.room(key)
      if (room.today >= c.dailyApplyCap || room.lastHour >= c.maxPerHour) { await save({ ...s, nextAt: t + 5 * 60_000 }); return 'limit' }
      s = await save({ ...s, queue: s.queue.slice(1), tried: [...s.tried, key].slice(-400), nextAt: t + nextGapMs(c, rand) })
      const r = await d.applyOne(key)
      if (STOP_ON.has(r.state)) { await save({ ...s, stopped: r.detail, queue: [] }); return 'stopped' }
      return 'tried'
    }
  }
}
export type AutoRunner = ReturnType<typeof createAutoRunner>
