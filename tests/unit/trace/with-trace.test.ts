import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TraceDenied, withTrace, type TraceEvent } from '../../../src/shared/trace'

let events: TraceEvent[]
const sink = (e: TraceEvent): void => { events.push(e) }
const base = { event: 'send_message', companyId: 'co', cardId: 'card', suiteId: 'slack', controller: 'slack' }
beforeEach(() => { events = []; vi.useFakeTimers(); vi.setSystemTime(new Date('2026-11-17T10:00:00Z')) })
afterEach(() => { vi.useRealTimers() })

describe('withTrace writes exactly one terminal event', () => {
  it('ok: returns the value and logs ok with duration and context', async () => {
    const p = withTrace(base, async () => { await new Promise((r) => setTimeout(r, 40)); return 'done' }, { sink })
    await vi.advanceTimersByTimeAsync(40)
    expect(await p).toBe('done')
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ outcome: 'ok', event: 'send_message', companyId: 'co', cardId: 'card', suiteId: 'slack', controller: 'slack', durationMs: 40 })
  })
  it('error: rethrows the same error and logs a redacted reason', async () => {
    const err = new Error('failed with nvapi-FAKEFAKEFAKE0000')
    await expect(withTrace(base, async () => { throw err }, { sink })).rejects.toBe(err)
    expect(events).toHaveLength(1)
    expect(events[0].outcome).toBe('error')
    expect(events[0].reason).not.toContain('nvapi-FAKEFAKEFAKE0000')
  })
  it('denied: a TraceDenied is logged as denied with its reason and rethrown', async () => {
    await expect(withTrace(base, async () => { throw new TraceDenied('channel not allowed') }, { sink })).rejects.toThrow('channel not allowed')
    expect(events).toMatchObject([{ outcome: 'denied', reason: 'channel not allowed' }])
  })
  it('cancelled: outside abort during the call', async () => {
    const outer = new AbortController()
    const p = withTrace({ ...base, signal: outer.signal }, (signal) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(new Error('stopped')))), { sink })
    outer.abort()
    await expect(p).rejects.toBeTruthy()
    expect(events.map((e) => e.outcome)).toEqual(['cancelled'])
  })
  it('cancelled: already aborted before it starts, so the call never runs', async () => {
    const outer = new AbortController(); outer.abort()
    let seen = false
    await expect(withTrace({ ...base, signal: outer.signal }, async (s) => { seen = s.aborted; return 1 }, { sink })).rejects.toBeTruthy()
    expect(events.map((e) => e.outcome)).toEqual(['cancelled'])
    expect(seen).toBe(false) // the call never starts once cancelled
  })
  it('cancelled: a function that ignores the signal is still ended at abort', async () => {
    const outer = new AbortController()
    const p = withTrace({ ...base, signal: outer.signal }, () => new Promise<void>(() => undefined), { sink })
    outer.abort()
    await expect(p).rejects.toBeTruthy()
    expect(events.map((e) => e.outcome)).toEqual(['cancelled'])
  })
  it('timeout: logs timeout, aborts the inner signal, rejects', async () => {
    let aborted = false
    const p = withTrace({ ...base, timeoutMs: 1000 }, (s) => new Promise<void>(() => { s.addEventListener('abort', () => { aborted = true }) }), { sink })
    const assertion = expect(p).rejects.toThrow(/Timed out/)
    await vi.advanceTimersByTimeAsync(1000)
    await assertion
    expect(events.map((e) => e.outcome)).toEqual(['timeout'])
    expect(aborted).toBe(true)
  })
  it('a late result after timeout does not add a second event', async () => {
    const p = withTrace({ ...base, timeoutMs: 100 }, () => new Promise((r) => setTimeout(() => r('late'), 500)), { sink })
    const assertion = expect(p).rejects.toBeTruthy()
    await vi.advanceTimersByTimeAsync(600)
    await assertion
    expect(events).toHaveLength(1)
  })
  it('never breaks the call when the sink throws', async () => {
    await expect(withTrace(base, async () => 7, { sink: () => { throw new Error('disk full') } })).resolves.toBe(7)
  })
  it('reuses a given correlation id and makes one otherwise', async () => {
    await withTrace({ ...base, corr: 'c-123' }, async () => 1, { sink })
    await withTrace(base, async () => 1, { sink, newId: () => 'gen-1' })
    expect(events.map((e) => e.corr)).toEqual(['c-123', 'gen-1'])
  })
  it('redacts meta before it is stored', async () => {
    await withTrace({ ...base, meta: { token: 'abc', text: 'x'.repeat(300) } }, async () => 1, { sink })
    expect((events[0].meta as any).token).toBe('[redacted]')
    expect(String((events[0].meta as any).text)).toContain('300 chars')
  })
  it('classify: a failure returned in the result is logged as that outcome, and the result is returned untouched', async () => {
    const res = { ok: false, code: 'missing_scope', error: 'no write permission' }
    const classify = (r: unknown) => (r as typeof res).ok ? { outcome: 'ok' as const } : { outcome: 'denied' as const, reason: (r as typeof res).error }
    expect(await withTrace({ ...base, classify }, async () => res, { sink })).toBe(res)
    expect(events).toMatchObject([{ outcome: 'denied', reason: 'no write permission' }])
  })
  it('classify: a throwing classifier cannot lose the event', async () => {
    await expect(withTrace({ ...base, classify: () => { throw new Error('bad') } }, async () => 1, { sink })).rejects.toThrow('bad')
    expect(events.map((e) => e.outcome)).toEqual(['error'])
  })
})
