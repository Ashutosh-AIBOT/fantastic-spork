import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFile } from '../storage/atomic-write'
import { localDateIso } from '../../shared/system-mode'

export interface DailyObserverDeps {
  userData: string
  runEarthScan: () => Promise<{ ok: boolean; summary: string }>
  now?: () => Date
}

/** Runs the shared laptop scan once per calendar day, so no card needs to scan it itself. */
export class DailyObserver {
  private readonly filePath: string

  constructor(private readonly deps: DailyObserverDeps) {
    this.filePath = join(deps.userData, 'daily-observer.json')
  }

  async runOnceToday(): Promise<{ summary: string; ranNow: boolean }> {
    const today = localDateIso(this.deps.now?.() ?? new Date())
    const stored = await this.readStored()
    if (stored && stored.date === today) return { summary: stored.summary, ranNow: false }
    const res = await this.deps.runEarthScan()
    await atomicWriteFile(this.filePath, JSON.stringify({ date: today, summary: res.summary }, null, 2))
    return { summary: res.summary, ranNow: true }
  }

  private async readStored(): Promise<{ date: string; summary: string } | null> {
    try {
      const raw = JSON.parse(await fs.readFile(this.filePath, 'utf8')) as { date?: string; summary?: string }
      return raw && typeof raw.date === 'string' && typeof raw.summary === 'string' ? { date: raw.date, summary: raw.summary } : null
    } catch {
      return null
    }
  }
}
