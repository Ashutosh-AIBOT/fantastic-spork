import type { DatabaseSync } from 'node:sqlite'
import type { AnswerMode } from '../../shared/answer-modes'
import type { ResearchJob } from '../../shared/research'
import { createCache } from './cache'
import { createEvents } from './events'
import { createJobs } from './jobs'
import { runJob, type LoopDeps } from './loop'


/** The research engine: jobs are stored, one deep job runs at a time (the next ones wait, queued), progress goes to listeners, a repeated question in 24 hours is answered from the cache. */
export interface ResearchCtx { scope: string; id: string }
export function createResearch(db: DatabaseSync, loopFor: (ctx: ResearchCtx) => LoopDeps, now: () => number = Date.now) {
  const ctxOf = new Map<string, ResearchCtx>(); const tag = (id: string): { scope?: string; id?: string } => { const c = ctxOf.get(id); return c ? { scope: c.scope, id: c.id } : {} }
  const jobs = createJobs(db, now); const cache = createCache(db, now); const events = createEvents()
  const aborts = new Map<string, AbortController>(); const waiting: string[] = []; let busy = false; const done = new Map<string, Array<(j: ResearchJob) => void>>()
  const finish = (j: ResearchJob): void => { for (const f of done.get(j.id) ?? []) f(j); done.delete(j.id) }
  async function pump(): Promise<void> {
    if (busy) return; const id = waiting.shift(); if (!id) return
    const job = jobs.get(id); if (!job || job.state !== 'queued') return void pump()
    const loop = loopFor(ctxOf.get(id) ?? { scope: 'planet', id: 'earth' }); busy = true; const ac = new AbortController(); aborts.set(id, ac); jobs.update(id, { state: 'running', startedAt: now() }); events.emit({ jobId: id, state: 'running', ...tag(id) })
    try {
      const r = await runJob({ ...job, state: 'running' }, { ...loop, onStep: (s) => { jobs.addStep(id, s); events.emit({ jobId: id, state: 'running', step: s, ...tag(id) }); loop.onStep?.(s, job) } }, ac.signal)
      jobs.update(id, { state: r.state, answer: r.answer, endedAt: r.endedAt, partialReason: r.partialReason, timeline: r.timeline })
      if (r.state === 'done' && r.answer) cache.store(r.question, r.mode, r.answer)
      events.emit({ jobId: id, state: r.state, partial: r.state === 'partial', ...tag(id) }); finish(jobs.get(id)!)
    } finally { aborts.delete(id); ctxOf.delete(id); busy = false; void pump() }
  }
  return {
    jobs, events,
    /** Starts a job (or returns the cached answer as a finished job). */
    start(question: string, mode: AnswerMode, budgetSec: number, ctx: ResearchCtx = { scope: 'planet', id: 'earth' }): ResearchJob {
      const hit = cache.lookup(question, mode)
      const j = jobs.create(question, mode, budgetSec)
      if (hit) { jobs.update(j.id, { state: 'done', answer: hit, endedAt: now(), partialReason: undefined }); return jobs.get(j.id)! }
      ctxOf.set(j.id, ctx); waiting.push(j.id); void pump(); return jobs.get(j.id)!
    },
    cancel(id: string): boolean { const ac = aborts.get(id); if (ac) { ac.abort(); return true } const at = waiting.indexOf(id); if (at >= 0) { waiting.splice(at, 1); jobs.update(id, { state: 'cancelled', endedAt: now(), partialReason: 'Stopped by you.' }); events.emit({ jobId: id, state: 'cancelled', ...tag(id) }); finish(jobs.get(id)!); return true } return false },
    /** Resolves when the job has ended. */
    wait(id: string): Promise<ResearchJob> { const j = jobs.get(id); if (j && !['queued', 'running'].includes(j.state)) return Promise.resolve(j); return new Promise((res) => done.set(id, [...(done.get(id) ?? []), res])) }
  }
}

let current: ReturnType<typeof createResearch> | null = null
/** The app's research engine (set once when the agents are wired), for the MCP tools. */
export const setAppResearch = (r: ReturnType<typeof createResearch>): void => { current = r }
export const appResearch = (): ReturnType<typeof createResearch> | null => current
