import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createKnowledge, evaluate, search, type Golden, type Knowledge } from '../../src/main/knowledge'

/** Golden set over a fixture corpus (plan v4 §M): keyword questions and meaning questions, at two levels. */
const MEANING: Record<string, number> = { rupee: 0, currency: 0, forex: 0, dollar: 0, job: 1, hiring: 1, vacancy: 1, developer: 1, flood: 2, monsoon: 2, rain: 2 }
const vec = (t: string): Float32Array => { const v = new Float32Array(512); for (const w of t.toLowerCase().split(/[^a-z]+/)) { const d = MEANING[w]; if (d !== undefined) v[d] += 1 } v[511] = 0.01; return v }
const T0 = Date.UTC(2026, 10, 27, 8)
const CORPUS: Record<string, string[]> = {
  bbc: ['Rupee slides against the dollar', 'Monsoon rain floods Mumbai', 'Parliament passes data bill'],
  jobs: ['Remote React developer wanted', 'Startup hiring backend engineers', 'Weekly vacancy roundup'],
  noise: ['Celebrity wedding photos', 'Top ten holiday desserts', 'Horoscope for Friday']
}
const GOLDEN: Golden[] = [
  { q: 'rupee dollar', node: { scope: 'void', id: '' }, expect: ['rupee slides'] },
  { q: 'currency forex', node: { scope: 'void', id: '' }, expect: ['rupee slides'] },
  { q: 'developer jobs', node: { scope: 'card', id: 'jobs-card' }, expect: ['react developer', 'hiring backend', 'vacancy roundup'] },
  { q: 'flood', node: { scope: 'void', id: '' }, expect: ['monsoon rain'] }
]

describe('evaluation harness (K-10): hybrid beats keyword-only on the golden set', () => {
  let dir: string; let k: Knowledge
  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'keval-')); k = createKnowledge(dir, () => T0)
    k.setScope(async (n) => (n.scope === 'card' ? ['jobs'] : null))
    let i = 0
    for (const [site, titles] of Object.entries(CORPUS)) k.store.ingest(site, titles.map((t) => ({ title: t, url: `https://${site}.ex/${++i}`, publishedAt: new Date(T0).toISOString(), snippet: `${t}.`, sourceId: `${site}:f`, siteId: site, hash: `e${i}`, fetchedAt: new Date(T0).toISOString() })))
    k.setEmbedder(() => ({ model: 'fake', embed: async (ts: string[]) => ts.map(vec) }))
    await k.indexVectors(64)
  })
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  it('scores both, and hybrid is at least as good everywhere and better overall', async () => {
    const keyword = await evaluate(async (q, n) => search(k.store.db, await k.scopeOf(n), q, { now: T0 }), GOLDEN)
    const hybrid = await evaluate((q, n) => k.hybrid(n, q, { now: T0 }), GOLDEN)
    expect(hybrid.recallAt10).toBeGreaterThan(keyword.recallAt10)
    expect(hybrid.ndcgAt10).toBeGreaterThanOrEqual(keyword.ndcgAt10)
    expect(hybrid.recallAt10).toBe(1)
    expect(keyword.misses.map((m) => m.q)).toContain('currency forex')
    expect(hybrid.misses).toEqual([])
  })
})
