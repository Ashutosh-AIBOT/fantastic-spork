import { describe, expect, it } from 'vitest'
import {
  failureOf,
  isReadable,
  nextRetryAt,
  ROUND_GAP_MS,
  step,
  type LadderState
} from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const T0 = Date.parse('2026-11-01T10:00:00Z')
const DAY = 86_400_000

describe('repair ladder', () => {
  it('first failure starts round 1', () => {
    const s = step(undefined, { type: 'read-failed', failure: 'error', reason: 'HTTP 500', at: T0 })
    expect(s).toEqual({ kind: 'retrying', round: 1, at: T0, reason: 'HTTP 500' })
    expect(isReadable(s)).toBe(true)
    expect(nextRetryAt(s)).toBe(T0 + ROUND_GAP_MS)
  })

  it('a failure less than ROUND_GAP_MS after round 1 does not advance the round', () => {
    const r1 = step(undefined, { type: 'read-failed', failure: 'timeout', reason: 'timeout 1', at: T0 })
    const same = step(r1, { type: 'read-failed', failure: 'timeout', reason: 'timeout 2', at: T0 + 2 * 3600_000 })
    expect(same).toEqual({ kind: 'retrying', round: 1, at: T0, reason: 'timeout 2' })
  })

  it('rounds 2 and 3 on later days', () => {
    const r1 = step(undefined, { type: 'read-failed', failure: 'error', reason: 'err1', at: T0 })
    const r2 = step(r1, { type: 'read-failed', failure: 'error', reason: 'err2', at: T0 + DAY })
    expect(r2).toEqual({ kind: 'retrying', round: 2, at: T0 + DAY, reason: 'err2' })
    const r3 = step(r2, { type: 'read-failed', failure: 'error', reason: 'err3', at: T0 + 2 * DAY })
    expect(r3).toEqual({ kind: 'retrying', round: 3, at: T0 + 2 * DAY, reason: 'err3' })
  })

  it('a success from any retrying round returns to reading', () => {
    const r2: LadderState = { kind: 'retrying', round: 2, at: T0, reason: 'err' }
    expect(step(r2, { type: 'read-ok', at: T0 + DAY })).toEqual({ kind: 'reading' })
  })

  it('no new items is not a failure', () => {
    expect(failureOf({ outcome: 'ok', reason: undefined })).toBeNull()
    expect(failureOf({ outcome: 'ok', reason: 'The feed answered and has nothing new right now.' })).toBeNull()
    expect(failureOf({ outcome: 'blocked', reason: '403' })).toBe('blocked')
    expect(failureOf({ outcome: 'empty', reason: 'No items' })).toBe('empty')
    expect(failureOf({ outcome: 'error', reason: 'Request timed out' })).toBe('timeout')
    expect(failureOf({ outcome: 'error', reason: 'Parse error' })).toBe('error')
  })

  it('blocked after round 3 with canUseSession false goes to replaced only when a substitute is chosen, else stays retrying(3) with reason', () => {
    const r3: LadderState = { kind: 'retrying', round: 3, at: T0, reason: 'HTTP 403' }
    const checked = step(r3, { type: 'check', at: T0 + DAY, canUseSession: false })
    expect(checked).toEqual({ kind: 'retrying', round: 3, at: T0, reason: 'HTTP 403' })
    const replaced = step(checked, { type: 'substitute-chosen', by: 'jb-alt', at: T0 + DAY })
    expect(replaced).toEqual({ kind: 'replaced', by: 'jb-alt', since: T0 + DAY })
    expect(isReadable(replaced)).toBe(false)
  })

  it('blocked after round 3 with canUseSession true goes to needs-session', () => {
    const r3: LadderState = { kind: 'retrying', round: 3, at: T0, reason: 'HTTP 403' }
    const ns = step(r3, { type: 'check', at: T0 + DAY, canUseSession: true })
    expect(ns).toEqual({ kind: 'needs-session', since: T0 + DAY, reason: 'HTTP 403' })
    expect(isReadable(ns)).toBe(false)
  })

  it('needs-session after 14 days without signed-in moves on (check event)', () => {
    const ns: LadderState = { kind: 'needs-session', since: T0, reason: 'login required' }
    expect(step(ns, { type: 'check', at: T0 + 13 * DAY, canUseSession: true })).toEqual(ns)
    const rem = step(ns, { type: 'check', at: T0 + 14 * DAY, canUseSession: true })
    expect(rem.kind).toBe('removed')
    expect(isReadable(rem)).toBe(false)
  })

  it('signed-in returns to retrying(1)', () => {
    const ns: LadderState = { kind: 'needs-session', since: T0, reason: 'login required' }
    expect(step(ns, { type: 'signed-in', at: T0 + DAY })).toEqual({
      kind: 'retrying', round: 1, at: T0 + DAY, reason: 'Signed in; retrying'
    })
  })

  it('empty after round 3 asks for a dedicated reader (stays retrying(3) until dedicated-built)', () => {
    const r3: LadderState = { kind: 'retrying', round: 3, at: T0, reason: 'empty' }
    const checked = step(r3, { type: 'check', at: T0 + DAY, canUseSession: false })
    expect(checked).toEqual(r3)
  })

  it('dedicated-built returns to reading but a later failure starts round 1 again', () => {
    const r3: LadderState = { kind: 'retrying', round: 3, at: T0, reason: 'empty' }
    const ok = step(r3, { type: 'dedicated-built', at: T0 + DAY })
    expect(ok).toEqual({ kind: 'reading' })
    expect(step(ok, { type: 'read-failed', failure: 'error', reason: 'changed dom', at: T0 + 2 * DAY })).toEqual({
      kind: 'retrying', round: 1, at: T0 + 2 * DAY, reason: 'changed dom'
    })
  })

  it('substitute-chosen sets replaced and isReadable is false', () => {
    const s = step({ kind: 'reading' }, { type: 'substitute-chosen', by: 'jb-better', at: T0 })
    expect(s).toEqual({ kind: 'replaced', by: 'jb-better', since: T0 })
    expect(isReadable(s)).toBe(false)
  })

  it('removed is terminal for read events but a revive is a manual step() with type read-ok', () => {
    const rem: LadderState = { kind: 'removed', since: T0, reason: 'dead' }
    expect(step(rem, { type: 'read-failed', failure: 'error', reason: 'x', at: T0 + DAY })).toEqual(rem)
    expect(step(rem, { type: 'read-ok', at: T0 + 2 * DAY })).toEqual({ kind: 'reading' })
  })
})
