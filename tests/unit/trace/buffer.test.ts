import { describe, expect, it } from 'vitest'
import { TRACE_TTL_MS, TraceBuffer, type TraceEvent } from '../../../src/shared/trace'

let clock = Date.parse('2026-11-17T10:00:00Z')
const ev = (over: Partial<TraceEvent> = {}): TraceEvent => ({
  id: Math.random().toString(36), ts: new Date(clock).toISOString(), event: 'send', outcome: 'ok', durationMs: 5,
  companyId: 'co_a', cardId: 'card_1', ...over
})
const make = (o = {}) => new TraceBuffer({ now: () => clock, ...o })

describe('TraceBuffer', () => {
  it('keeps the last 15 minutes: an event just under 15 min old stays, one just over goes', () => {
    clock = Date.parse('2026-11-17T10:00:00Z')
    const b = make()
    b.add(ev({ ts: new Date(clock - (TRACE_TTL_MS - 1000)).toISOString(), id: 'young' }))
    b.add(ev({ ts: new Date(clock - (TRACE_TTL_MS + 1000)).toISOString(), id: 'old' }))
    expect(b.read('co_a', 'global').map((e) => e.id)).toEqual(['young'])
    clock += 2000
    expect(b.read('co_a', 'global')).toEqual([])
  })
  it('files an event under its card and under global, and under its hub when it has one', () => {
    const b = make()
    b.add(ev({ id: 'e1', hubId: 'h1' }))
    expect(b.read('co_a', 'card:card_1')).toHaveLength(1)
    expect(b.read('co_a', 'hub:h1')).toHaveLength(1)
    expect(b.read('co_a', 'global')).toHaveLength(1)
    expect(b.read('co_a', 'card:card_2')).toHaveLength(0)
  })
  it("never lets one working space read another working space's events (same card id)", () => {
    const b = make()
    b.add(ev({ companyId: 'co_a' }))
    b.add(ev({ companyId: 'co_b' }))
    expect(b.read('co_a', 'card:card_1')).toHaveLength(1)
    expect(b.read('co_b', 'card:card_1')).toHaveLength(1)
    expect(b.read('co_c', 'card:card_1')).toHaveLength(0)
    expect(b.read(undefined, 'card:card_1')).toHaveLength(0)
  })
  it('caps each scope and keeps the newest', () => {
    const b = make({ maxPerScope: 3 })
    for (let i = 0; i < 5; i++) b.add(ev({ id: `e${i}` }))
    expect(b.read('co_a', 'global').map((e) => e.id)).toEqual(['e2', 'e3', 'e4'])
  })
  it('filters by outcome, suite and correlation id', () => {
    const b = make()
    b.add(ev({ id: 'a', outcome: 'denied', suiteId: 'slack', corr: 'c1' }))
    b.add(ev({ id: 'b', outcome: 'ok', suiteId: 'whatsapp', corr: 'c2' }))
    expect(b.read('co_a', 'global', { outcome: 'denied' }).map((e) => e.id)).toEqual(['a'])
    expect(b.read('co_a', 'global', { suiteId: 'whatsapp' }).map((e) => e.id)).toEqual(['b'])
    expect(b.read('co_a', 'global', { corr: 'c1' }).map((e) => e.id)).toEqual(['a'])
  })
  it('prune frees idle scopes and clearCard removes one card only', () => {
    const b = make()
    b.add(ev({ cardId: 'x' })); b.add(ev({ cardId: 'y' }))
    b.clearCard('co_a', 'x')
    expect(b.read('co_a', 'card:x')).toHaveLength(0)
    expect(b.read('co_a', 'card:y')).toHaveLength(1)
    clock += TRACE_TTL_MS + 1
    b.prune()
    expect(b.read('co_a', 'global')).toEqual([])
  })
})
