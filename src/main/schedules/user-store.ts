import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { isInScope } from '../../shared/card-scope'
import { isDue, validateSchedule, type Cadence, type UserSchedule } from '../../shared/schedules'
import { atomicWriteFileSync } from '../storage/atomic-write'

/**
 * The person's own schedules and checks, one list per card (P13). A card reads its own schedules and,
 * with `includeChildren`, those of its descendants (by hierarchy path); never a sibling's or a parent's.
 */
export class UserScheduleStore {
  constructor(private readonly file: string, private readonly now: () => Date = () => new Date()) {}

  private load(): UserSchedule[] {
    if (!existsSync(this.file)) return []
    try { const v = JSON.parse(readFileSync(this.file, 'utf8')) as unknown; return Array.isArray(v) ? (v as UserSchedule[]) : [] } catch { return [] }
  }

  private save(all: UserSchedule[]): void {
    mkdirSync(dirname(this.file), { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.file, JSON.stringify(all, null, 2), { mode: 0o600 })
  }

  list(q: { cardId: string; path?: UserSchedule['cardPath']; includeChildren?: boolean }): UserSchedule[] {
    return this.load().filter((s) => s.cardId === q.cardId || Boolean(q.includeChildren && q.path?.length && s.cardPath && isInScope(q.path, s.cardPath)))
  }

  add(input: { cardId: string; cardPath?: UserSchedule['cardPath']; title: string; note?: string; cadence: Cadence }): UserSchedule {
    const err = validateSchedule(input, this.now())
    if (err) throw new Error(err)
    if (!input.cardId.trim()) throw new Error('A schedule must belong to a card.')
    const item: UserSchedule = {
      id: randomUUID(), cardId: input.cardId, cardPath: input.cardPath, title: input.title.trim().slice(0, 140), note: input.note?.trim().slice(0, 500) || undefined,
      cadence: input.cadence, enabled: true, createdAt: this.now().toISOString(), lastFiredAt: null
    }
    this.save([...this.load(), item])
    return item
  }

  /** Pause/resume. The card id must match: a card can only change its own schedules. */
  setEnabled(cardId: string, id: string, enabled: boolean): UserSchedule {
    const all = this.load()
    const s = all.find((x) => x.id === id && x.cardId === cardId)
    if (!s) throw new Error('No such schedule on this card.')
    s.enabled = enabled
    this.save(all)
    return s
  }

  remove(cardId: string, id: string): boolean {
    const all = this.load()
    const next = all.filter((x) => !(x.id === id && x.cardId === cardId))
    if (next.length === all.length) return false
    this.save(next)
    return true
  }

  /** Marks every due schedule fired (once, even after a long sleep) and returns them; a past once-schedule is then disabled. */
  takeDue(): UserSchedule[] {
    const now = this.now()
    const all = this.load()
    const due = all.filter((s) => isDue(s, now))
    if (!due.length) return []
    for (const s of due) { s.lastFiredAt = now.toISOString(); if (s.cadence.type === 'once') s.enabled = false }
    this.save(all)
    return due
  }
}
