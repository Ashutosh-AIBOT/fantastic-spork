import { describe, expect, it } from 'vitest'
import { KeyPool, NoKeyAvailableError, outcomeOf, type PoolKey } from '../../src/main/ai-pool/key-pool'
import { PooledNimProvider, type KeyProviderFactory } from '../../src/main/ai-pool/pooled-provider'
import { NimHttpError } from '../../src/main/dashboard/ai-provider'

const keys = (n: number, rpm = 40): PoolKey[] => Array.from({ length: n }, (_, i) => ({ id: `k${i + 1}`, label: `Key ${i + 1}`, fingerprint: `…000${i + 1}`, rpm, maxConcurrent: 4 }))

/** A pool on a fake clock: sleeping moves the clock instead of waiting. */
function fakePool(n: number, rpm = 40) {
  const clock = { t: Date.UTC(2026, 10, 27, 10, 0, 0) }
  const pool = new KeyPool({ now: () => clock.t, sleep: async (ms) => { clock.t += ms }, random: () => 0.5 })
  pool.setKeys(keys(n, rpm))
  return { pool, clock }
}

describe('NVIDIA key pool: limits, states and fair use', () => {
  it('spreads calls evenly: 200 calls over 5 keys of 40/min use each key 40 times', async () => {
    const { pool } = fakePool(5)
    const used = new Map<string, number>()
    for (let i = 0; i < 200; i += 1) { const l = await pool.acquire('interactive', { deadlineMs: 0 }); used.set(l.key.id, (used.get(l.key.id) ?? 0) + 1); l.done({ kind: 'ok' }) }
    expect([...used.values()]).toEqual([40, 40, 40, 40, 40])
    expect(pool.stats().capacityRpm).toBe(200)
    await expect(pool.acquire('interactive', { deadlineMs: 0 })).rejects.toBeInstanceOf(NoKeyAvailableError)
  })

  it('a used-up budget refills over the minute: the 201st call waits ~1.5 s, not forever', async () => {
    const { pool, clock } = fakePool(5)
    for (let i = 0; i < 200; i += 1) (await pool.acquire('interactive')).done({ kind: 'ok' })
    const before = clock.t
    const l = await pool.acquire('interactive', { deadlineMs: 5000 })
    expect(clock.t - before).toBeGreaterThan(0)
    expect(clock.t - before).toBeLessThanOrEqual(1600)
    l.done({ kind: 'ok' })
  })

  it('429 cools the key (Retry-After honoured) and the next calls use the other keys', async () => {
    const { pool, clock } = fakePool(3)
    const first = await pool.acquire('interactive')
    first.done({ kind: 'rate-limited', retryAfterMs: 30_000 })
    const next = await Promise.all([pool.acquire('interactive'), pool.acquire('interactive')])
    expect(next.map((l) => l.key.id)).not.toContain(first.key.id)
    expect(pool.stats().keys.find((k) => k.id === first.key.id)).toMatchObject({ state: 'cooling', until: clock.t + 30_000 })
    clock.t += 30_001
    expect(pool.stats().keys.find((k) => k.id === first.key.id)?.state).toBe('ready')
  })

  it('no credit (402) = off until the next UTC day; rejected (401) = off until tested again', async () => {
    const { pool, clock } = fakePool(2)
    const a = await pool.acquire('interactive'); a.done({ kind: 'drained' })
    const b = await pool.acquire('interactive'); b.done({ kind: 'invalid' })
    await expect(pool.acquire('interactive', { deadlineMs: 1000 })).rejects.toBeInstanceOf(NoKeyAvailableError)
    clock.t = Date.UTC(2026, 10, 28, 0, 0, 1)
    expect(pool.stats().keys.map((k) => k.state)).toEqual(['ready', 'invalid'])
    pool.reset(b.key.id)
    expect(pool.stats().ready).toBe(2)
  })

  it('background work keeps 30 % of every key free for your own requests', async () => {
    const { pool } = fakePool(1, 10)
    let bg = 0
    for (;;) { try { (await pool.acquire('background', { deadlineMs: 0 })).done({ kind: 'ok' }); bg += 1 } catch { break } }
    expect(bg).toBe(7)
    const mine = await pool.acquire('interactive', { deadlineMs: 0 })
    expect(mine.key.id).toBe('k1')
  })

  it('maps NVIDIA errors to key states', () => {
    expect(outcomeOf(new NimHttpError(429, 'x', 1200))).toEqual({ kind: 'rate-limited', retryAfterMs: 1200 })
    expect(outcomeOf(new NimHttpError(402, 'x')).kind).toBe('drained')
    expect(outcomeOf(new NimHttpError(403, 'x')).kind).toBe('invalid')
    expect(outcomeOf(new NimHttpError(400, 'x')).kind).toBe('neutral')
    expect(outcomeOf(new NimHttpError(503, 'x')).kind).toBe('error')
    expect(outcomeOf(Object.assign(new Error('a'), { name: 'AbortError' })).kind).toBe('neutral')
  })
})

describe('PooledNimProvider: same API, retries on another key', () => {
  const secrets = (id: string): string => `nvapi-secret-${id}`
  function provider(behave: (key: string, model: string) => 'ok' | number, n = 3) {
    const { pool } = fakePool(n)
    const calls: string[] = []
    const factory: KeyProviderFactory = (c) => ({
      chat: async () => { calls.push(`${c.apiKey}:${c.modelPrimary}`); const r = behave(c.apiKey, c.modelPrimary); if (r !== 'ok') throw new NimHttpError(r, `nim http ${r}`); return { content: `hi from ${c.apiKey}`, modelUsed: c.modelPrimary, tokens: 3 } },
      listModels: async () => ['m'],
      streamChat: async function* () { calls.push(`${c.apiKey}:${c.modelPrimary}`); const r = behave(c.apiKey, c.modelPrimary); if (r !== 'ok') throw new NimHttpError(r, `nim http ${r}`); yield 'a'; yield 'b' }
    })
    return { p: new PooledNimProvider(pool, secrets, { modelPrimary: 'big', modelFallback: 'small' }, 'interactive', factory), pool, calls }
  }

  it('a 429 on one key is retried once on another key, invisibly', async () => {
    const { p, pool, calls } = provider((key) => (key.endsWith('k1') ? 429 : 'ok'))
    const r = await p.chat([{ role: 'user', content: 'q' }])
    expect(r.content).toMatch(/^hi from nvapi-secret-k[23]$/)
    expect(calls[0]).toBe('nvapi-secret-k1:big')
    expect(pool.stats().keys.find((k) => k.id === 'k1')?.state).toBe('cooling')
  })

  it('when both keys of the primary model fail, the fallback model is tried (as NimProvider does)', async () => {
    const { p, calls } = provider((_k, model) => (model === 'big' ? 503 : 'ok'))
    const r = await p.chat([{ role: 'user', content: 'q' }])
    expect(r.modelUsed).toBe('small')
    expect(calls.filter((c) => c.endsWith(':big'))).toHaveLength(2)
  })

  it('a bad request (400) is not retried on other keys and does not cool the key', async () => {
    const { p, pool, calls } = provider(() => 400)
    await expect(p.chat([{ role: 'user', content: 'q' }])).rejects.toThrow(/400/)
    expect(calls).toHaveLength(1)
    expect(pool.stats().ready).toBe(3)
  })

  it('streams through the pool and moves on from a key that fails before sending text', async () => {
    const { p } = provider((key) => (key.endsWith('k1') ? 429 : 'ok'))
    const out: string[] = []
    for await (const piece of p.streamChat([{ role: 'user', content: 'q' }])) out.push(piece)
    expect(out.join('')).toBe('ab')
  })

  it('chatJson works through the pool (inherited from NimProvider)', async () => {
    const { pool } = fakePool(1)
    const factory: KeyProviderFactory = () => ({ chat: async () => ({ content: '{"a":1}', modelUsed: 'm', tokens: 1 }), listModels: async () => [], streamChat: async function* () { yield '' } })
    const p = new PooledNimProvider(pool, secrets, { modelPrimary: 'm' }, 'interactive', factory)
    expect((await p.chatJson([{ role: 'user', content: 'q' }])).data).toEqual({ a: 1 })
  })
})
