import { NimHttpError } from '../dashboard/ai-provider'
import type { AiPriority } from '../../shared/ai-pool'
import { outcomeOf, retriable, type KeyPool } from './key-pool'

export const EMBED_MODEL = 'nvidia/llama-3.2-nv-embedqa-1b-v2'
export const EMBED_DIM = 512
const BASE = 'https://integrate.api.nvidia.com/v1'

export type EmbedInput = 'passage' | 'query'
export type Embedder = (texts: string[], input: EmbedInput, priority?: AiPriority) => Promise<Float32Array[]>

/**
 * NVIDIA embeddings through the key pool (plan v4 §G): `passage` when indexing, `query` when asking; 512 dimensions
 * (the model's Matryoshka sizes allow it); long texts are cut at the end by the service. One retry on another key.
 */
export function poolEmbedder(pool: KeyPool, secretOf: (id: string) => string | null, fetchFn: typeof fetch = fetch, model = EMBED_MODEL, dim = EMBED_DIM): Embedder {
  return async (texts, input, priority = 'background') => {
    if (!texts.length) return []
    const tried = new Set<string>()
    let last: unknown
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const lease = await pool.acquire(priority, { exclude: tried, deadlineMs: priority === 'interactive' ? 3000 : 30_000 })
      tried.add(lease.key.id)
      try {
        const key = secretOf(lease.key.id); if (!key) throw new NimHttpError(401, 'key unreadable')
        const res = await fetchFn(`${BASE}/embeddings`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, input: texts.map((t) => t.slice(0, 6000)), input_type: input, encoding_format: 'float', truncate: 'END', dimensions: dim }), signal: AbortSignal.timeout(60_000) })
        if (!res.ok) { const ra = Number(res.headers.get('retry-after')); throw new NimHttpError(res.status, `nim embeddings http ${res.status}`, Number.isFinite(ra) && ra > 0 ? ra * 1000 : undefined) }
        const body = (await res.json()) as { data?: Array<{ embedding: number[]; index: number }> }
        const out = (body.data ?? []).sort((a, b) => a.index - b.index).map((d) => Float32Array.from(d.embedding))
        if (out.length !== texts.length) throw new Error('nim embeddings: wrong number of vectors')
        lease.done({ kind: 'ok' })
        return out
      } catch (err) {
        const o = outcomeOf(err); lease.done(o); last = err
        if (!retriable(o) || pool.size < 2) throw err
      }
    }
    throw last
  }
}
