import { randomUUID } from 'node:crypto'
import { readFile, rename } from 'node:fs/promises'

export interface ReadJsonProblem {
  path: string
  reason: 'unreadable' | 'invalid-json' | 'wrong-shape'
  /** Where the bad file was moved so nothing is lost; absent when it could not be read. */
  quarantinedTo?: string
  error?: unknown
}

export interface ReadJsonOptions<T> {
  /** Return false when the parsed value is not the shape this store expects. */
  isValid?: (value: unknown) => value is T
  onProblem?: (problem: ReadJsonProblem) => void
}

/**
 * Read a JSON store file without ever throwing. A missing file gives the fallback quietly.
 * A file that is empty, cut off, not JSON or the wrong shape is moved to `<file>.corrupt-<time>`
 * (so the next save cannot overwrite the evidence), reported once, and the fallback is returned.
 * A file that cannot be read at all (permissions) is left alone and reported.
 */
export async function readJsonSafe<T>(
  path: string,
  fallback: () => T,
  options: ReadJsonOptions<T> = {}
): Promise<T> {
  const report = (problem: ReadJsonProblem): void => {
    try {
      options.onProblem?.(problem)
    } catch {
      /* reporting must never break loading */
    }
  }
  let text: string
  try {
    text = await readFile(path, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') report({ path, reason: 'unreadable', error })
    return fallback()
  }
  let reason: ReadJsonProblem['reason'] | null = null
  let parsed: unknown
  try {
    parsed = JSON.parse(text.replace(/^﻿/, ''))
    if (options.isValid && !options.isValid(parsed)) reason = 'wrong-shape'
  } catch {
    reason = 'invalid-json'
  }
  if (reason === null) return parsed as T
  const quarantinedTo = `${path}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}`
  try {
    await rename(path, quarantinedTo)
    report({ path, reason, quarantinedTo })
  } catch (error) {
    report({ path, reason, error })
  }
  return fallback()
}
