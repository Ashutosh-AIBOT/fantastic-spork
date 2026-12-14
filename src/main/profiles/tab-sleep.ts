import type { BrowserWindow } from 'electron'
import { readFileSync } from 'node:fs'
import { freemem, totalmem } from 'node:os'
import { log } from '../logging'

/**
 * Site tabs are put to sleep (their page closed, reopened when clicked) in two cases:
 * 1. the whole app was idle for the "sleep after" setting: every tab but the shown ones sleeps (as before);
 * 2. the machine runs low on memory: the tab not shown for the longest sleeps, one every tick, like Chrome's
 *    tab discarding. Card tabs (they run the card's background work) and tabs playing sound never sleep this way,
 *    and nothing changes while memory is fine, so unread counts and background pages keep working.
 */
export interface TabState { key: string; audible: boolean }

export interface TabSleepDeps {
  manager: {
    getActiveKey(): string | null
    getSecondaryKey(): string | null
    viewStates(): TabState[]
    destroyInactiveExcept(keepKeys: string[], mainWindow?: BrowserWindow): number
  }
  window: () => BrowserWindow | null
  /** A sign-in is running in a tab: nothing sleeps. */
  blocked: () => boolean
  idleSleepMinutes: () => Promise<number>
  lastActivity: () => number
}

const TICK_MS = 30_000
/** A tab left less than this ago is not put to sleep for memory. */
export const MIN_HIDDEN_MS = 5 * 60_000

/** Memory the system can still hand out: MemAvailable on Linux (it counts cache that can be freed), free memory elsewhere. */
export function availableMemory(): number {
  try {
    const m = /MemAvailable:\s+(\d+) kB/.exec(readFileSync('/proc/meminfo', 'utf8'))
    if (m) return Number(m[1]) * 1024
  } catch { /* not Linux */ }
  return freemem()
}

/** Low means less than 1 GB, or less than 12% of the memory on a small machine. */
export const memoryIsLow = (available: number, total: number): boolean => available < Math.min(1024 ** 3, total * 0.12)

const isCardTab = (key: string): boolean => key.startsWith('card:')

/** The tab not shown for the longest, if it was hidden for at least MIN_HIDDEN_MS; never a shown, card or sounding tab. */
export function pickTabToSleep(tabs: TabState[], keep: ReadonlySet<string>, lastShown: ReadonlyMap<string, number>, now: number): string | null {
  let pick: string | null = null
  let oldest = now - MIN_HIDDEN_MS
  for (const tab of tabs) {
    if (keep.has(tab.key) || isCardTab(tab.key) || tab.audible) continue
    const shown = lastShown.get(tab.key) ?? now
    if (shown <= oldest) { oldest = shown; pick = tab.key }
  }
  return pick
}

export function startTabSleep(deps: TabSleepDeps): NodeJS.Timeout {
  const lastShown = new Map<string, number>()
  return setInterval(() => {
    void (async () => {
      const now = Date.now()
      const keep = [deps.manager.getActiveKey(), deps.manager.getSecondaryKey()].filter(Boolean) as string[]
      const tabs = deps.manager.viewStates()
      for (const key of keep) lastShown.set(key, now)
      for (const tab of tabs) if (!lastShown.has(tab.key)) lastShown.set(tab.key, now) // first seen counts as shown
      for (const key of [...lastShown.keys()]) if (!tabs.some((t) => t.key === key)) lastShown.delete(key)
      const win = deps.window()
      if (!win || win.isDestroyed() || deps.blocked()) return
      const idleMinutes = await deps.idleSleepMinutes()
      if (idleMinutes > 0 && now - deps.lastActivity() >= idleMinutes * 60_000) {
        deps.manager.destroyInactiveExcept(keep, win)
        return
      }
      const available = availableMemory()
      if (!memoryIsLow(available, totalmem())) return
      const key = pickTabToSleep(tabs, new Set(keep), lastShown, now)
      if (!key) return
      deps.manager.destroyInactiveExcept(tabs.map((t) => t.key).filter((k) => k !== key), win)
      log.info('[TAB_SLEEP] event=slept reason=low_memory', { key, hiddenMinutes: Math.round((now - (lastShown.get(key) ?? now)) / 60_000), availableMb: Math.round(available / 1024 ** 2) })
    })()
  }, TICK_MS)
}
