import type { KnowledgeNode } from '../../shared/knowledge'
import type { Hit } from './query'

/** One golden question (plan v4 §M): asked at a level, with the item titles a good answer must find. */
export interface Golden { q: string; node: KnowledgeNode; expect: string[] }
export interface EvalReport { questions: number; recallAt5: number; recallAt10: number; ndcgAt10: number; p50Ms: number; p95Ms: number; misses: Array<{ q: string; missing: string[] }> }

const pct = (xs: number[], p: number): number => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor((s.length - 1) * p))] ?? 0 }

/**
 * Scores a search function on golden questions: recall@5 / @10 (how many expected items were found), nDCG@10 (found
 * high), latency p50 / p95, and what was missed. Runs offline (tests use fixtures and a fake embedder); a nightly
 * opt-in run can use the real NVIDIA pool and write the report to the work folder's 60-reports/eval.
 */
export async function evaluate(run: (q: string, node: KnowledgeNode) => Promise<Hit[]>, golden: readonly Golden[], now: () => number = Date.now): Promise<EvalReport> {
  let r5 = 0; let r10 = 0; let nd = 0; const ms: number[] = []; const misses: EvalReport['misses'] = []
  for (const g of golden) {
    const t0 = now(); const hits = await run(g.q, g.node); ms.push(now() - t0)
    const titles = hits.slice(0, 10).map((h) => h.title.toLowerCase())
    const want = g.expect.map((e) => e.toLowerCase())
    const found = (k: number): number => want.filter((w) => titles.slice(0, k).some((t) => t.includes(w))).length / Math.max(1, want.length)
    r5 += found(5); r10 += found(10)
    const dcg = titles.reduce((s, t, i) => s + (want.some((w) => t.includes(w)) ? 1 / Math.log2(i + 2) : 0), 0)
    const ideal = want.slice(0, 10).reduce((s, _w, i) => s + 1 / Math.log2(i + 2), 0)
    nd += ideal ? dcg / ideal : 0
    const missing = want.filter((w) => !titles.some((t) => t.includes(w)))
    if (missing.length) misses.push({ q: g.q, missing })
  }
  const n = Math.max(1, golden.length)
  const round = (x: number): number => Math.round(x * 1000) / 1000
  return { questions: golden.length, recallAt5: round(r5 / n), recallAt10: round(r10 / n), ndcgAt10: round(nd / n), p50Ms: pct(ms, 0.5), p95Ms: pct(ms, 0.95), misses }
}
