import type { RunRecord } from '../health'

export type LadderState =
  | { kind: 'reading' }
  | { kind: 'retrying'; round: 1 | 2 | 3; at: number; reason: string }
  | { kind: 'needs-session'; since: number; reason: string }
  | { kind: 'dedicated'; since: number }
  | { kind: 'replaced'; by: string; since: number }
  | { kind: 'removed'; since: number; reason: string }

export type Failure = 'blocked' | 'timeout' | 'empty' | 'error'

export type LadderEvent =
  | { type: 'read-failed'; failure: Failure; reason: string; at: number }
  | { type: 'read-ok'; at: number }
  | { type: 'signed-in'; at: number }
  | { type: 'dedicated-built'; at: number }
  | { type: 'substitute-chosen'; by: string; at: number }
  | { type: 'check'; at: number; canUseSession: boolean }

export const ROUND_GAP_MS = 20 * 3600_000
const SESSION_WAIT_MS = 14 * 86_400_000

/** Classifies a run outcome into a failure kind, or null when ok (including no new items). */
export function failureOf(run: Pick<RunRecord, 'outcome' | 'reason'>): Failure | null {
  if (run.outcome === 'ok') return null
  if (run.outcome === 'blocked') return 'blocked'
  if (run.outcome === 'empty') return 'empty'
  return /timeout|timed out|abort/i.test(run.reason ?? '') ? 'timeout' : 'error'
}

/** Pure state transition for a website's repair ladder. */
export function step(state: LadderState | undefined, ev: LadderEvent): LadderState {
  const cur: LadderState = state ?? { kind: 'reading' }
  if (ev.type === 'read-ok' || ev.type === 'dedicated-built') return { kind: 'reading' }
  if (cur.kind === 'removed' || cur.kind === 'replaced') return cur
  if (ev.type === 'substitute-chosen') return { kind: 'replaced', by: ev.by, since: ev.at }
  if (ev.type === 'signed-in') return { kind: 'retrying', round: 1, at: ev.at, reason: 'Signed in; retrying' }
  if (ev.type === 'read-failed') {
    if (cur.kind !== 'retrying') return { kind: 'retrying', round: 1, at: ev.at, reason: ev.reason }
    if (ev.at - cur.at < ROUND_GAP_MS) return { ...cur, reason: ev.reason }
    if (cur.round < 3) return { kind: 'retrying', round: (cur.round + 1) as 2 | 3, at: ev.at, reason: ev.reason }
    return { ...cur, reason: ev.reason }
  }
  if (cur.kind === 'retrying' && cur.round === 3 && ev.canUseSession) {
    return { kind: 'needs-session', since: ev.at, reason: cur.reason }
  }
  if (cur.kind === 'needs-session' && ev.at - cur.since >= SESSION_WAIT_MS) {
    return { kind: 'removed', since: ev.at, reason: `${cur.reason} (no sign-in after 14 days)` }
  }
  return cur
}

/** Whether the scheduler may attempt reading this website. */
export function isReadable(state: LadderState | undefined): boolean {
  if (!state) return true
  return state.kind === 'reading' || state.kind === 'retrying' || state.kind === 'dedicated'
}

/** When a retrying website should be tried again, or null if not retrying. */
export function nextRetryAt(state: LadderState): number | null {
  return state.kind === 'retrying' ? state.at + ROUND_GAP_MS : null
}
