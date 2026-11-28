import type { ResearchState, ResearchStep } from '../../shared/research'
export interface ProgressEvent { jobId: string; state: ResearchState; step?: ResearchStep; partial?: boolean }
/** Progress of research jobs: the window listens through IPC, tests listen directly. */
export function createEvents(): { on: (fn: (e: ProgressEvent) => void) => () => void; emit: (e: ProgressEvent) => void } {
  const subs = new Set<(e: ProgressEvent) => void>()
  return { on: (fn) => { subs.add(fn); return () => subs.delete(fn) }, emit: (e) => { for (const fn of subs) { try { fn(e) } catch { /* a listener never stops a job */ } } } }
}
