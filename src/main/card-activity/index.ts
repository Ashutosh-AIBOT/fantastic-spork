import { join } from 'node:path'
import type { ActivityQuery, CombinedActivityQuery } from '../../shared/card-activity'
import { IpcChannels } from '../../shared/ipc-contract'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'
import { exportCombined, readCombined } from './query'
import { ActivityClock } from './clock'
import { CardActivityStore } from './store'

export { CardActivityStore, cardFolder, cleanEvent, sanitizeErrorStack } from './store'
export { exportCombined, readCombined } from './query'
export { logAgentChatActivity } from './agent-log'
export { logAgentCall, logTrigger } from './system-events'
export { ActivityClock, checkNetworkClockSkew, computeMedian } from './clock'

let store: CardActivityStore | null = null
let clock: ActivityClock | null = null
let purgeTimer: ReturnType<typeof setInterval> | null = null
let lastPurge: { at: number; ok: boolean } | null = null

/** For "Schedules & checks": when the 30-day purge and the network clock check last ran. */
export const activityJobsState = (): { purge: { at: number; ok: boolean } | null; clock: { checkedAt: number; skewMs: number | null } | null } => {
  const c = clock?.current()
  return { purge: lastPurge, clock: c && c.checkedAt ? { checkedAt: c.checkedAt, skewMs: c.skewMs } : null }
}

/** Stops the daily purge & clock timer (app shutdown, tests). */
export function stopCardActivity(): void {
  if (purgeTimer) { clearInterval(purgeTimer); purgeTimer = null }
  clock?.stop()
  clock = null
}
/** The app's activity store (null before `registerCardActivity` ran). */
export const cardActivity = (): CardActivityStore | null => store

const LEVEL_OF_ID = (id: string): string => {
  const m = /^(L(?:[1-9]|1[0-2])):/.exec(id)
  if (m) return m[1]!
  if (/card-profilehome$|^profile-home-/.test(id)) return 'L11'
  return 'L12'
}

/**
 * Card activity: per-card daily JSON-lines logs under `<userData>/card-activity`. The renderer sends batches of
 * clicks, cursor stops and edits; every app log line that names a card is copied in as `log`, so agent calls and
 * card work sit next to what the person did. Files older than 30 days are deleted at start and every day.
 */
export function registerCardActivity(userData: string): CardActivityStore {
  const activityRoot = join(userData, 'card-activity')
  clock ??= new ActivityClock()
  clock.start()
  store ??= new CardActivityStore(activityRoot, { skewMs: () => clock?.current().skewMs ?? null })
  const s = store
  const purge = (): void => { try { s.purge(); lastPurge = { at: Date.now(), ok: true } } catch (e) { lastPurge = { at: Date.now(), ok: false }; log.warn('card activity purge failed', { error: String(e) }) } }
  purge()
  if (!purgeTimer) { purgeTimer = setInterval(purge, 24 * 60 * 60 * 1000); purgeTimer.unref?.() }
  log.subscribe((entry) => {
    if (!entry.projectId) return
    try { s.append([{ t: Date.parse(entry.ts) || Date.now(), kind: entry.category === 'a2a' ? 'agent' : 'log', cardId: entry.projectId, level: LEVEL_OF_ID(entry.projectId), detail: `[${entry.level}] ${entry.message}` }]) } catch { /* logging must not fail */ }
  })
  handleInvoke(IpcChannels.ActivityAppend, async (batch: unknown) => ({ ok: true as const, value: Array.isArray(batch) ? s.append(batch) : 0 }))
  handleInvoke(IpcChannels.ActivityRead, async (q: ActivityQuery) => { try { return { ok: true as const, value: s.read({ cardId: String(q?.cardId ?? ''), ...(q?.day ? { day: String(q.day) } : {}), ...(Array.isArray(q?.kinds) ? { kinds: q.kinds } : {}), limit: Math.min(Number(q?.limit) || 500, 5000) }) } } catch (e) { return { ok: false as const, error: String(e) } } })
  handleInvoke(IpcChannels.ActivityCards, async () => { try { return { ok: true as const, value: s.cards() } } catch (e) { return { ok: false as const, error: String(e) } } })
  handleInvoke(IpcChannels.ActivityCombined, async (q: CombinedActivityQuery) => { try { return { ok: true as const, value: readCombined(s.dir, q ?? {}) } } catch (e) { return { ok: false as const, error: String(e) } } })
  handleInvoke(IpcChannels.ActivityExport, async (p: { query?: CombinedActivityQuery; format?: 'jsonl' | 'csv' }) => { try { return { ok: true as const, value: exportCombined(s.dir, p?.query ?? {}, p?.format === 'csv' ? 'csv' : 'jsonl') } } catch (e) { return { ok: false as const, error: String(e) } } })
  return s
}
