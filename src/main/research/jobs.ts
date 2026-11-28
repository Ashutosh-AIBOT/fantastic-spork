import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { AnswerMode } from '../../shared/answer-modes'
import type { ResearchJob, ResearchStep } from '../../shared/research'

export interface Jobs {
  create: (question: string, mode: AnswerMode, budgetSec: number) => ResearchJob
  update: (id: string, patch: Partial<ResearchJob>) => void
  addStep: (id: string, step: ResearchStep) => void
  get: (id: string) => ResearchJob | null
  list: (limit?: number) => ResearchJob[]
  /** Called at app start: jobs left `running` or `queued` by a closed app become `interrupted`. */
  markInterrupted: () => number
}
/** Research jobs, kept in the knowledge database (table `research_jobs`) so a closed app never loses what was found so far. */
export function createJobs(db: DatabaseSync, now: () => number = Date.now): Jobs {
  db.exec('CREATE TABLE IF NOT EXISTS research_jobs (id TEXT PRIMARY KEY, at INTEGER NOT NULL, state TEXT NOT NULL, json TEXT NOT NULL)')
  const save = (j: ResearchJob): void => { db.prepare('INSERT OR REPLACE INTO research_jobs (id, at, state, json) VALUES (?, ?, ?, ?)').run(j.id, j.startedAt, j.state, JSON.stringify(j)) }
  const get = (id: string): ResearchJob | null => { const r = db.prepare('SELECT json FROM research_jobs WHERE id = ?').get(id) as { json: string } | undefined; return r ? (JSON.parse(r.json) as ResearchJob) : null }
  return {
    create(question, mode, budgetSec) { const j: ResearchJob = { id: randomUUID(), question: question.slice(0, 2000), mode, budgetSec, state: 'queued', startedAt: now(), steps: [] }; save(j); return j },
    update(id, patch) { const j = get(id); if (j) save({ ...j, ...patch, id }) },
    addStep(id, step) { const j = get(id); if (j) save({ ...j, steps: [...j.steps, step] }) },
    get,
    list(limit = 20) { return (db.prepare('SELECT json FROM research_jobs ORDER BY at DESC LIMIT ?').all(Math.min(limit, 100)) as Array<{ json: string }>).map((r) => JSON.parse(r.json) as ResearchJob) },
    markInterrupted() {
      const rows = db.prepare("SELECT json FROM research_jobs WHERE state IN ('running','queued')").all() as Array<{ json: string }>
      for (const r of rows) { const j = JSON.parse(r.json) as ResearchJob; save({ ...j, state: 'interrupted', endedAt: now(), partialReason: 'The app was closed while this was running.' }) }
      return rows.length
    }
  }
}
