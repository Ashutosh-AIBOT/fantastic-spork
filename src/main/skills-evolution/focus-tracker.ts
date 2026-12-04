import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { safeCardId, writeCardFile, type CardFilesDirs } from './card-files-store'
import type { FocusScoreEntry, FocusSummary } from './types'

export interface FocusDirs extends CardFilesDirs {
  focusDir?: string
}

const defaultFocusDir = (dirs?: FocusDirs): string => dirs?.focusDir ?? join(homedir(), '.cosmic', 'focus-scores')

function readEntries(cardId: string, dirs?: FocusDirs): FocusScoreEntry[] {
  const file = join(defaultFocusDir(dirs), `${safeCardId(cardId)}.json`)
  if (!existsSync(file)) return []
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function avg(nums: number[]): number {
  if (nums.length === 0) return 0
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10
}

/** Records a daily focus score entry for a card and updates `focus-priorities.json`. */
export function recordFocusDay(
  cardId: string,
  entry: FocusScoreEntry,
  priorities?: string[],
  dirs?: FocusDirs
): FocusSummary {
  const dir = defaultFocusDir(dirs)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const existing = readEntries(cardId, dirs).filter((e) => e.date !== entry.date)
  const next = [...existing, entry].sort((a, b) => a.date.localeCompare(b.date)).slice(-90)
  atomicWriteFileSync(join(dir, `${safeCardId(cardId)}.json`), JSON.stringify(next, null, 2), { mode: 0o600 })

  if (priorities) {
    writeCardFile(
      cardId,
      'focus-priorities.json',
      JSON.stringify({ priorities: priorities.slice(0, 10), updatedAt: new Date().toISOString() }, null, 2),
      'xomni-local',
      dirs
    )
  }
  return getFocusSummary(cardId, 30, dirs)
}

/** Returns rolling 7-day & 30-day focus scores, trend, and top priorities for a card. */
export function getFocusSummary(cardId: string, _days = 30, dirs?: FocusDirs): FocusSummary {
  const entries = readEntries(cardId, dirs)
  const last7 = entries.slice(-7).map((e) => e.focusScore)
  const last30 = entries.slice(-30).map((e) => e.focusScore)
  const prev7 = entries.slice(-14, -7).map((e) => e.focusScore)
  const rolling7dAvg = avg(last7)
  const rolling30dAvg = avg(last30)
  const prevAvg = avg(prev7)
  const trend: FocusSummary['trend'] =
    prev7.length === 0 ? 'flat' : rolling7dAvg > prevAvg + 2 ? 'up' : rolling7dAvg < prevAvg - 2 ? 'down' : 'flat'

  let priorities: string[] = []
  try {
    const pFile = join(dirs?.xomniDir ?? join(homedir(), '.cosmic', 'card-xomni'), safeCardId(cardId), 'focus-priorities.json')
    if (existsSync(pFile)) {
      const parsed = JSON.parse(readFileSync(pFile, 'utf8')) as { priorities?: unknown }
      if (Array.isArray(parsed.priorities)) priorities = parsed.priorities.filter((x): x is string => typeof x === 'string')
    }
  } catch { /* ignore */ }

  return {
    cardId,
    rolling7dAvg,
    rolling30dAvg,
    latestScore: entries.length > 0 ? entries[entries.length - 1].focusScore : null,
    trend,
    priorities,
    entries: entries.slice(-30)
  }
}
