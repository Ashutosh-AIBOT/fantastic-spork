import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CardActivityStore } from '../../src/main/card-activity/store'
import { logAgentCall, logTrigger } from '../../src/main/card-activity/system-events'
import { buildDigest } from '../../src/shared/mirror'
import type { ActivityEvent } from '../../src/shared/card-activity'

const T = new Date(2026, 10, 29, 10, 15).getTime()
const mk = () => { const s = new CardActivityStore(mkdtempSync(join(tmpdir(), 'sysev-')), { now: () => T }); return s }

describe('events the owner wants in the log (B-07)', () => {
  it('an MCP call becomes an agent event with the caller, the tool, the outcome and the time; never the argument values', () => {
    const s = mk(); logAgentCall({ caller: 'mcp:hermes', tool: 'sync_run', tier: 'act', status: 'done', cardId: 'vp-ashutosh-card-profilehome', durationMs: 420, argKeys: ['x'] }, s, T)
    const [e] = s.read({ cardId: 'vp-ashutosh-card-profilehome', day: '2026-11-29' })
    expect(e).toMatchObject({ kind: 'agent', source: { layer: 'agent', method: 'hermes' }, outcome: 'ok', durationMs: 420 }); expect(e!.detail).toBe('sync_run · act · done')
    logAgentCall({ caller: 'mcp:claude-code', tool: 'x', tier: 'write', status: 'error', cardId: 'vp-ashutosh-card-profilehome', error: 'locked' }, s, T)
    expect(s.read({ cardId: 'vp-ashutosh-card-profilehome', day: '2026-11-29' }).at(-1)).toMatchObject({ outcome: 'error', source: { method: 'claude-code' } })
  })
  it('a scraper run or a schedule run is a trigger event with what and how many', () => {
    const s = mk(); logTrigger({ name: 'scraper-read-now', detail: '12 sites', outcome: 'ok' }, s, T); logTrigger({ name: 'schedule', detail: 'Pay rent', outcome: 'ok' }, s, T)
    const all = s.read({ cardId: 'app', day: '2026-11-29' }); expect(all.map((e) => e.source)).toEqual([{ layer: 'main', method: 'trigger:scraper-read-now' }, { layer: 'main', method: 'trigger:schedule' }])
  })
  it('the digest says which agent did what, and when, and counts triggers', () => {
    const at = (h: number, o: Partial<ActivityEvent>): ActivityEvent => ({ t: new Date(2026, 10, 29, h, 5).getTime(), kind: 'agent', cardId: 'c', level: 'L11', ...o })
    const ev: ActivityEvent[] = [
      at(9, { source: { layer: 'agent', method: 'hermes' }, detail: 'sync_run · act · done' }), at(9, { source: { layer: 'agent', method: 'hermes' }, detail: 'sync_run · act · done' }), at(14, { source: { layer: 'agent', method: 'claude-code' }, detail: 'desk_add · write · error', outcome: 'error' }),
      at(11, { detail: 'Q: what changed? | A: x' }), at(11, { detail: 'from Profile Home: Q: why | A: y' }),
      at(10, { kind: 'log', source: { layer: 'main', method: 'schedule fire' }, detail: 'Pay rent' }), at(10, { kind: 'log', source: { layer: 'main', method: 'trigger:scraper-read-now' }, detail: '12 sites' })
    ]
    const d = buildDigest('2026-11-29', ev, [])
    expect(d.agents).toEqual({ hermes: 2, 'claude-code': 1, 'ask-xomni': 2 })
    expect(d.agentActs).toEqual(expect.arrayContaining([{ who: 'hermes', what: 'sync_run', n: 2, hours: [9], errors: 0 }, { who: 'claude-code', what: 'desk_add', n: 1, hours: [14], errors: 1 }]))
    expect(d.triggers).toEqual({ schedule: 1, 'scraper-read-now': 1 })
  })
})
