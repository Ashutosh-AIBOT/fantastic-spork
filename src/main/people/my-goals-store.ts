import { promises as fs } from 'node:fs'
import { dirname } from 'node:path'
import {
  commitPlanVersion,
  createInitialMyGoalsDocument,
  upsertDayResultInDoc,
  type DayExecutionResult,
  type MyGoalsDocument,
  type YearGoalPlan
} from '../../shared/my-goals'
import { atomicWriteFile } from '../storage/atomic-write'

/** Crash-safe hierarchical MyGoals store: versioned Year->Month->Week->Day plans + immutable date-keyed daily results. */
export class MyGoalsStore {
  private cache: Record<string, MyGoalsDocument> | null = null

  constructor(
    private readonly filePath: string,
    private readonly now: () => string = () => new Date().toISOString()
  ) {}

  private async load(): Promise<Record<string, MyGoalsDocument>> {
    if (this.cache) return this.cache
    try {
      const raw = JSON.parse(await fs.readFile(this.filePath, 'utf8')) as Record<string, MyGoalsDocument>
      this.cache = raw && typeof raw === 'object' ? raw : {}
    } catch {
      this.cache = {}
    }
    return this.cache
  }

  private async writeAll(all: Record<string, MyGoalsDocument>): Promise<void> {
    await fs.mkdir(dirname(this.filePath), { recursive: true })
    await atomicWriteFile(this.filePath, JSON.stringify(all, null, 2))
    this.cache = all
  }

  async get(personId: string): Promise<MyGoalsDocument> {
    const all = await this.load()
    return all[personId] ?? createInitialMyGoalsDocument(new Date(this.now()).getFullYear(), '', this.now())
  }

  async savePlan(personId: string, plan: YearGoalPlan, author: string, changeNote: string): Promise<MyGoalsDocument> {
    const all = await this.load()
    const cur = all[personId] ?? createInitialMyGoalsDocument(plan.year, plan.yearTarget, this.now())
    const next = commitPlanVersion(cur, plan, author, changeNote, this.now())
    await this.writeAll({ ...all, [personId]: next })
    return next
  }

  async upsertDayResult(
    personId: string,
    date: string,
    patch: Partial<Omit<DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>>,
    actor: string
  ): Promise<MyGoalsDocument> {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Date must be YYYY-MM-DD.')
    const all = await this.load()
    const cur = all[personId] ?? createInitialMyGoalsDocument(Number(date.slice(0, 4)), '', this.now())
    const next = upsertDayResultInDoc(cur, date, patch, actor, this.now())
    await this.writeAll({ ...all, [personId]: next })
    return next
  }
}
