import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Disposables } from '../../../src/main/lifecycle/disposables'
import { installProcessGuards } from '../../../src/main/lifecycle/process-guards'
import { FetchTimeoutError, fetchWithTimeout } from '../../../src/main/network/fetch-with-timeout'
import { createTraceHub } from '../../../src/main/trace/hub'

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-11-17T10:00:00Z')) })
afterEach(() => { vi.useRealTimers() })

describe('Disposables', () => {
  it('dispose stops every interval and timeout: no timers left', () => {
    const d = new Disposables(); const tick = vi.fn()
    d.interval(tick, 100); d.interval(tick, 50); d.timeout(tick, 1000)
    expect(vi.getTimerCount()).toBe(3)
    d.dispose()
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(5000)
    expect(tick).not.toHaveBeenCalled()
  })
  it('a fired timeout forgets itself; a removed one never fires', () => {
    const d = new Disposables(); const a = vi.fn(); const b = vi.fn()
    d.timeout(a, 10); const stopB = d.timeout(b, 20)
    stopB(); vi.advanceTimersByTime(30)
    expect(a).toHaveBeenCalledTimes(1); expect(b).not.toHaveBeenCalled()
    expect(d.size).toBe(0)
  })
  it('one failing cleanup does not stop the others, and dispose twice is safe', () => {
    const d = new Disposables(); const ok = vi.fn()
    d.add(() => { throw new Error('x') }); d.add(ok)
    d.dispose(); d.dispose()
    expect(ok).toHaveBeenCalledTimes(1)
  })
  it('things added after dispose are cleaned up immediately (no leaks after quit)', () => {
    const d = new Disposables(); d.dispose(); const c = vi.fn()
    d.add(c)
    expect(c).toHaveBeenCalledTimes(1)
    d.interval(() => undefined, 10)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('installProcessGuards', () => {
  it('reports unhandled rejections and exceptions, once per message per window', () => {
    const p = new EventEmitter(); const report = vi.fn()
    installProcessGuards(p, { report })
    p.emit('unhandledRejection', new Error('boom')); p.emit('unhandledRejection', new Error('boom'))
    p.emit('uncaughtException', new Error('other'))
    expect(report).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(6000)
    p.emit('unhandledRejection', new Error('boom'))
    expect(report).toHaveBeenCalledTimes(3)
  })
  it('raises one alarm in an error storm', () => {
    const p = new EventEmitter(); const onStorm = vi.fn()
    installProcessGuards(p, { report: vi.fn(), onStorm, stormLimit: 5 })
    for (let i = 0; i < 12; i++) p.emit('uncaughtException', new Error(`e${i}`))
    expect(onStorm).toHaveBeenCalledTimes(1)
  })
  it('a throwing reporter never breaks the handler; dispose removes the listeners', () => {
    const p = new EventEmitter()
    const off = installProcessGuards(p, { report: () => { throw new Error('bad') } })
    expect(() => p.emit('uncaughtException', new Error('x'))).not.toThrow()
    off()
    expect(p.listenerCount('uncaughtException')).toBe(0)
  })
})

describe('fetchWithTimeout', () => {
  const slow = (ms: number): typeof fetch => ((_u: unknown, init?: RequestInit) =>
    new Promise((resolve, reject) => {
      const abort = (): void => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
      if (init?.signal?.aborted) return abort() // a real fetch rejects at once on a cancelled signal
      const t = setTimeout(() => resolve(new Response('ok')), ms)
      init?.signal?.addEventListener('abort', () => { clearTimeout(t); abort() })
    })) as typeof fetch
  it('returns the response when it is fast enough', async () => {
    const p = fetchWithTimeout('https://x', { timeoutMs: 1000, fetchImpl: slow(100) })
    await vi.advanceTimersByTimeAsync(100)
    expect(await (await p).text()).toBe('ok')
    expect(vi.getTimerCount()).toBe(0)
  })
  it('rejects with FetchTimeoutError when too slow', async () => {
    const p = fetchWithTimeout('https://x', { timeoutMs: 1000, fetchImpl: slow(5000) })
    const assertion = expect(p).rejects.toBeInstanceOf(FetchTimeoutError)
    await vi.advanceTimersByTimeAsync(1000)
    await assertion
  })
  it('honours the caller cancel (AbortError, not a timeout), also if already cancelled', async () => {
    const c = new AbortController()
    const p = fetchWithTimeout('https://x', { signal: c.signal, fetchImpl: slow(5000) })
    c.abort()
    await expect(p).rejects.toMatchObject({ name: 'AbortError' })
    const done = new AbortController(); done.abort()
    await expect(fetchWithTimeout('https://x', { signal: done.signal, fetchImpl: slow(5000) })).rejects.toMatchObject({ name: 'AbortError' })
  })
})

describe('createTraceHub', () => {
  it('records into the buffer and the log with the right level and category', async () => {
    const log = vi.fn()
    const hub = createTraceHub({ log, now: () => Date.now(), newId: () => 'c1' })
    await hub.run({ event: 'a2a.send_message', companyId: 'co', cardId: 'k1', suiteId: 'slack' }, async () => 1)
    await expect(hub.run({ event: 'send', companyId: 'co', cardId: 'k1' }, async () => { throw new Error('nope') })).rejects.toThrow('nope')
    expect(log.mock.calls.map((c) => [c[0], c[3]])).toEqual([['debug', 'a2a'], ['error', 'dispatch']])
    expect(hub.read('co', 'card:k1').map((e) => e.outcome)).toEqual(['ok', 'error'])
    expect(hub.read('other', 'card:k1')).toEqual([])
  })
  it('expires events after 15 minutes via the timer, and stops with dispose', () => {
    const hub = createTraceHub({ log: vi.fn() }); const d = new Disposables()
    hub.start(d)
    hub.sink({ id: 'a', ts: new Date().toISOString(), event: 'e', outcome: 'ok', durationMs: 1, companyId: 'co', cardId: 'k' })
    vi.advanceTimersByTime(16 * 60_000)
    expect(hub.read('co', 'global')).toEqual([])
    d.dispose()
    expect(vi.getTimerCount()).toBe(0)
  })
})
