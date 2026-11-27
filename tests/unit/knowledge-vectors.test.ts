import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { poolEmbedder } from '../../src/main/ai-pool/embed'
import { KeyPool } from '../../src/main/ai-pool/key-pool'
import { createKnowledge, type Knowledge } from '../../src/main/knowledge'
import { dot, quantize } from '../../src/main/knowledge/vectors'

/** A fake embedder: words → fixed directions; "money", "rupee", "currency" share one meaning. */
const MEANING: Record<string, number> = { rupee: 0, currency: 0, money: 0, dollar: 0, cricket: 1, match: 1, rain: 2, monsoon: 2, weather: 2 }
function fakeVec(text: string): Float32Array {
  const v = new Float32Array(512)
  for (const w of text.toLowerCase().split(/[^a-z]+/)) { const d = MEANING[w]; if (d !== undefined) v[d] += 1 }
  v[511] = 0.01
  return v
}

describe('vectors', () => {
  it('int8 quantisation keeps cosine order', () => {
    const a = quantize(fakeVec('rupee money')); const b = quantize(fakeVec('currency')); const c = quantize(fakeVec('cricket'))
    expect(dot(a, b)).toBeGreaterThan(0.9)
    expect(dot(a, c)).toBeLessThan(0.1)
  })

  it('NVIDIA embeddings: passage/query, 512 dims, retried on another key after a 429', async () => {
    const pool = new KeyPool(); pool.setKeys([{ id: 'a', label: 'A', fingerprint: '…a', rpm: 40, maxConcurrent: 4 }, { id: 'b', label: 'B', fingerprint: '…b', rpm: 40, maxConcurrent: 4 }])
    const bodies: Array<Record<string, unknown>> = []; const auth: string[] = []
    const fetchFn = vi.fn(async (_u: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body))); auth.push(String((init.headers as Record<string, string>).Authorization))
      if (auth.length === 1) return new Response('slow down', { status: 429, headers: { 'retry-after': '5' } })
      return new Response(JSON.stringify({ data: [{ index: 0, embedding: [1, 0] }] }), { status: 200 })
    })
    const embed = poolEmbedder(pool, (id) => `nvapi-${id}`, fetchFn as never)
    const [v] = await embed(['hello'], 'query', 'interactive')
    expect(Array.from(v!)).toEqual([1, 0])
    expect(bodies[0]).toMatchObject({ model: 'nvidia/llama-3.2-nv-embedqa-1b-v2', input_type: 'query', dimensions: 512, truncate: 'END' })
    expect(new Set(auth).size).toBe(2)
    expect(pool.stats().cooling).toBe(1)
  })
})

describe('hybrid search: keywords + meaning', () => {
  let dir: string; let k: Knowledge
  const T0 = Date.UTC(2026, 10, 27, 8)
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'kvec-'))
    k = createKnowledge(dir, () => T0)
    const mk = (t: string, i: number) => ({ title: t, url: `https://s.ex/${i}`, publishedAt: new Date(T0).toISOString(), snippet: `${t}.`, sourceId: 's:f', siteId: 's', hash: `h${i}`, fetchedAt: new Date(T0).toISOString() })
    k.store.ingest('s', [mk('Rupee slides against the dollar', 1), mk('Monsoon rain floods city', 2), mk('Cricket match abandoned', 3)])
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('without vectors it is keyword search; after indexing, a question with other words finds the item by meaning', async () => {
    expect(await k.hybrid({ scope: 'void', id: '' }, 'currency news')).toEqual([])
    const embed = vi.fn(async (texts: string[]) => texts.map(fakeVec))
    k.setEmbedder(() => ({ model: 'fake-512', embed }))
    expect(await k.indexVectors(32)).toBe(3)
    expect(await k.indexVectors(32)).toBe(0) // nothing left to embed
    const hits = await k.hybrid({ scope: 'void', id: '' }, 'currency news')
    expect(hits[0]!.title).toBe('Rupee slides against the dollar')
    expect(embed).toHaveBeenLastCalledWith(['currency news'], 'query', 'interactive')
  })

  it('a failing embedder never breaks search (falls back to keywords)', async () => {
    k.setEmbedder(() => ({ model: 'fake-512', embed: async (t: string[]) => t.map(fakeVec) }))
    await k.indexVectors(32)
    k.setEmbedder(() => ({ model: 'fake-512', embed: async () => { throw new Error('network down') } }))
    expect((await k.hybrid({ scope: 'void', id: '' }, 'cricket'))[0]!.title).toBe('Cricket match abandoned')
  })
})

describe('cost and speed', () => {
  it('one question asked at several levels is embedded once', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'kq-')); const k = createKnowledge(dir, () => Date.UTC(2026, 10, 27))
    k.store.ingest('s', [{ title: 'Rupee slides', url: 'https://s.ex/1', publishedAt: null, snippet: 'x', sourceId: 's:f', siteId: 's', hash: 'q1', fetchedAt: new Date(Date.UTC(2026, 10, 27)).toISOString() }])
    const embed = vi.fn(async (t: string[]) => t.map(fakeVec))
    k.setEmbedder(() => ({ model: 'fake-512', embed })); await k.indexVectors()
    embed.mockClear()
    for (let i = 0; i < 5; i += 1) await k.hybrid({ scope: 'void', id: '' }, 'currency news')
    expect(embed).toHaveBeenCalledTimes(1)
    rmSync(dir, { recursive: true, force: true })
  })
  it('SimHash distance without BigInt matches a bit-by-bit count', async () => {
    const { hamming } = await import('../../src/main/knowledge/gates')
    expect(hamming('ffffffffffffffff', '0000000000000000')).toBe(64)
    expect(hamming('8000000000000001', '0000000000000000')).toBe(2)
    expect(hamming('0123456789abcdef', '0123456789abcdef')).toBe(0)
  })
})
