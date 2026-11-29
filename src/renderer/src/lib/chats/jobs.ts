import { getConv, saveConv, type ConvMode, type StoredMsg } from './conversations'

/**
 * Goals and System jobs live inside the chat as messages (status working → done / error). Two things keep that honest:
 * a finished job is written into the SAVED conversation even if the person has opened another chat meanwhile, and a job
 * still marked "working" with no live run behind it (the app was closed) is shown as interrupted, never as working forever.
 */
export const liveJobs = new Set<number>()
export const MAX_PARALLEL = 3

export const INTERRUPTED = 'This job was interrupted (the app was closed before it finished). Ask again to retry.'

export function markInterrupted(msgs: readonly StoredMsg[], live: ReadonlySet<number> = liveJobs): StoredMsg[] {
  return msgs.map((m) => (m.job?.status === 'working' && !live.has(m.id) ? { ...m, text: INTERRUPTED, job: { ...m.job, status: 'error' as const } } : m))
}

/** Writes a finished job's reply into the saved conversation (the open chat updates itself separately). */
export function settleStored(ck: string, session: string, jid: number, text: string, status: 'done' | 'error', mode: ConvMode, plan?: NonNullable<StoredMsg['job']>['plan']): void {
  const c = getConv(ck, session)
  if (!c) return
  saveConv(ck, session, c.msgs.map((m) => (m.id === jid ? { ...m, text, job: { ...(m.job ?? { mode: 'goals' as const }), status, ...(plan?.length ? { plan } : {}) } } : m)), undefined, mode)
}

let running = 0
const waiting: Array<() => void> = []
/** At most MAX_PARALLEL jobs run at once; the others wait their turn (a normal question is never queued here). */
export async function runLimited<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= MAX_PARALLEL) await new Promise<void>((r) => waiting.push(r))
  running++
  try { return await fn() } finally { running--; waiting.shift()?.() }
}
