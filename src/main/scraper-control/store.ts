import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { applyPatch, defaultControl, type ProfileControl } from '../../shared/scraper-control'

/** The Scraper Controller's settings, one file for all profiles (`~/.cosmic/scraper-control/settings.json`). */
export class ControlStore {
  constructor(private readonly file: string) {}
  private all(): Record<string, ProfileControl> {
    try { return existsSync(this.file) ? (JSON.parse(readFileSync(this.file, 'utf8')) as Record<string, ProfileControl>) : {} } catch { return {} }
  }
  /** What the person has, filled in with the defaults for anything missing (older files, new fields). */
  get(personId: string): ProfileControl { const d = defaultControl(personId); const s = this.all()[personId]; return s ? applyPatch(d, s) : d }
  everyone(): Record<string, ProfileControl> { const a = this.all(); return Object.fromEntries(Object.keys(a).map((k) => [k, this.get(k)])) }
  set(personId: string, patch: unknown): ProfileControl {
    const next = applyPatch(this.get(personId), patch)
    mkdirSync(dirname(this.file), { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.file, JSON.stringify({ ...this.all(), [personId]: next }, null, 2), { mode: 0o600 })
    return next
  }
}
