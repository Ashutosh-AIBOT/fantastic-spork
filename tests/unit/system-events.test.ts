import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CardActivityStore } from '../../src/main/card-activity/store'
import { logTrigger } from '../../src/main/card-activity/system-events'
import { buildDigest, findingsOf, rulesImprove } from '../../src/shared/mirror'
import type { ActivityEvent } from '../../src/shared/card-activity'

const T = new Date(2026, 10, 29, 10, 15).getTime()
const mk = () => { const s = new CardActivityStore(mkdtempSync(join(tmpdir(), 'sysev-')), { now: () => T }); return s }

describe('events the owner wants in the log (B-07)', () => {
  it('a scraper run or a schedule run is a trigger event with what and how many', () => {
    const s = mk(); logTrigger({ name: 'scraper-read-now', detail: '12 sites', outcome: 'ok' }, s, T); logTrigger({ name: 'schedule', detail: 'Pay rent', outcome: 'ok' }, s, T)
    const all = s.read({ cardId: 'app', day: '2026-11-29' }); expect(all.map((e) => e.source)).toEqual([{ layer: 'main', method: 'trigger:scraper-read-now' }, { layer: 'main', method: 'trigger:schedule' }])
  })
  it('the digest says which agent did what, and when, and counts triggers', () => {
    const at = (h: number, o: Partial<ActivityEvent>): ActivityEvent => ({ t: new Date(2026, 10, 29, h, 5).getTime(), kind: 'agent', cardId: 'c', level: 'L11', ...o })
    const ev: ActivityEvent[] = [
      at(9, { detail: '[info] agent mcp:hermes · sync_run · done' }), at(9, { detail: '[info] agent mcp:hermes · sync_run · done' }), at(14, { detail: '[warn] agent mcp:claude-code · desk_add · error' }),
      at(11, { detail: 'Q: what changed? | A: x' }), at(11, { detail: 'from Profile Home: Q: why | A: y' }),
      at(10, { kind: 'log', source: { layer: 'main', method: 'schedule fire' }, detail: 'Pay rent' }), at(10, { kind: 'log', source: { layer: 'main', method: 'trigger:scraper-read-now' }, detail: '12 sites' })
    ]
    const d = buildDigest('2026-11-29', ev, [])
    expect(d.agents).toEqual({ hermes: 2, 'claude-code': 1, 'ask-xomni': 2 })
    expect(d.agentActs).toEqual(expect.arrayContaining([{ who: 'hermes', what: 'sync_run', n: 2, hours: [9], errors: 0 }, { who: 'claude-code', what: 'desk_add', n: 1, hours: [14], errors: 1 }]))
    expect(d.agentFailures).toBe(1)
    expect(d.triggers).toEqual({ schedule: 1, 'scraper-read-now': 1 })
  })
})

describe('a tool that keeps failing is a finding with advice (B-07)', () => {
  it('two or more failures of the same tool by the same agent', () => {
    const at = (h: number): ActivityEvent => ({ t: new Date(2026, 10, 29, h, 5).getTime(), kind: 'agent', cardId: 'c', level: 'L11', detail: '[warn] agent mcp:agent · get_card · error' })
    const f = findingsOf(buildDigest('2026-11-29', [at(10), at(11), { ...at(12), detail: '[info] agent mcp:agent · get_card · done' }], []))
    expect(f.map((x) => x.title)).toEqual(['agent: get_card failed 2 of 3 times']); expect(rulesImprove(f)[0]).toMatchObject({ text: 'Fix the failing agent tool: agent: get_card', who: 'code' })
  })
})

describe('folded repeats and error text (B-07)', () => {
  it('"done ×2" counts as two calls; an error line keeps its reason in the finding\'s evidence', () => {
    const at = (h: number, detail: string): ActivityEvent => ({ t: new Date(2026, 10, 29, h, 5).getTime(), kind: 'agent', cardId: 'c', level: 'L11', detail })
    const d = buildDigest('2026-11-29', [at(10, '[info] agent mcp:agent · search_knowledge · done ×3'), at(11, '[info] agent mcp:agent · search_knowledge · done'), at(12, '[warn] agent mcp:agent · get_card · error · not_found: no such card'), at(13, '[warn] agent mcp:agent · get_card · error · not_found: no such card')], [])
    expect(d.agentActs).toEqual(expect.arrayContaining([{ who: 'agent', what: 'search_knowledge', n: 4, hours: [10, 11], errors: 0 }, expect.objectContaining({ what: 'get_card', n: 2, errors: 2, why: 'not_found: no such card' })]))
    expect(findingsOf(d)[0]!.detail).toContain('not_found: no such card')
  })
})
