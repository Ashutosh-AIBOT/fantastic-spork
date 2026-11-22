import { stat } from 'node:fs/promises'

/**
 * Keeps the parsed content of one JSON file until the file changes (its modified time or size), so a store read many times a second does not parse megabytes each time.
 * Every caller gets its own copy: the fields other than `projects` and each project are cloned, so changing what was read (healing, edits before a write) cannot reach the cache.
 * The exception is a project marked `system` (thousands of cards made by the system, never edited in place): those are shared, which is what makes a copy cheap.
 */
export class FileCache<T extends { projects?: Array<unknown> }> {
  private entry: { mtimeMs: number; size: number; data: T } | null = null
  constructor(private readonly file: string) {}

  /** The cached content if the file is unchanged since it was remembered, else null (read the file). */
  async get(): Promise<T | null> {
    try { const s = await stat(this.file); const e = this.entry; return e && e.mtimeMs === s.mtimeMs && e.size === s.size ? this.copy(e.data) : null } catch { return null }
  }

  /** Remember what was just read from, or written to, the file. Returns the copy to hand to the caller. */
  async remember(data: T): Promise<T> {
    try { const s = await stat(this.file); this.entry = { mtimeMs: s.mtimeMs, size: s.size, data } } catch { this.entry = null }
    return this.copy(data)
  }

  /** Drop what is kept (after a write: what was written has not been through the reader's own healing, so the next read parses the file again). */
  forget(): void { this.entry = null }

  private copy(d: T): T {
    const { projects, ...rest } = d
    return { ...structuredClone(rest), ...(Array.isArray(projects) ? { projects: projects.map((p) => ((p as { system?: boolean } | null)?.system ? p : structuredClone(p))) } : {}) } as T
  }
}
