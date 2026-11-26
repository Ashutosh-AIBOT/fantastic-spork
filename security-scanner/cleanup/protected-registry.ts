import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../../src/main/storage/atomic-write'
import { isWithin, realPath } from './paths'

export interface ProtectedItem {
  /** Absolute real path. */
  path: string
  reason: string
  addedAt: string
  /** `default` items ship with the app and cannot be removed; `user` items were added by the person (or an agent on their behalf). */
  source: 'default' | 'user'
}

/** What is protected from the start: keys, logins, agent setups, personal folders, the Cosmic code and this registry itself. */
export function defaultProtected(home: string, stateDir: string): Array<Omit<ProtectedItem, 'addedAt' | 'source'>> {
  const h = (...p: string[]): string => join(home, ...p)
  return [
    { path: h('.ssh'), reason: 'SSH keys' },
    { path: h('.gnupg'), reason: 'GPG keys' },
    { path: h('.config', 'gh'), reason: 'GitHub CLI login' },
    { path: h('.hermes'), reason: 'Hermes agent and its memory' },
    { path: h('.openclaw'), reason: 'OpenClaw agent and its memory' },
    { path: h('.claude'), reason: 'Claude Code settings and memory' },
    { path: h('Documents'), reason: 'personal documents' },
    { path: h('Pictures'), reason: 'personal pictures' },
    { path: h('Desktop', 'Orbit-Dashboards'), reason: 'the Cosmic code itself' },
    { path: join(stateDir, 'protected.json'), reason: 'this list of protected items' },
    { path: join(stateDir, 'trash'), reason: 'the undo copies of deleted items (purged only through the trash)' }
  ]
}

/** Items the person said must never be deleted. A path is protected when it is, is inside, or contains a protected item. */
export class ProtectedRegistry {
  private readonly file: string

  constructor(private readonly home: string, private readonly stateDir: string, private readonly now: () => string = () => new Date().toISOString()) {
    this.file = join(stateDir, 'protected.json')
  }

  list(): ProtectedItem[] {
    const defaults = defaultProtected(this.home, this.stateDir).map((d): ProtectedItem => ({ ...d, path: realPath(d.path), addedAt: '', source: 'default' }))
    return [...defaults, ...this.readUser()]
  }

  add(path: string, reason: string): ProtectedItem {
    const real = realPath(path)
    const existing = this.list().find((i) => i.path === real)
    if (existing) return existing
    const item: ProtectedItem = { path: real, reason: reason.trim().slice(0, 300) || 'marked important', addedAt: this.now(), source: 'user' }
    this.writeUser([...this.readUser(), item])
    return item
  }

  /** Removes a user-added item; default items stay. Returns the removed item. */
  remove(path: string): ProtectedItem {
    const real = realPath(path)
    const user = this.readUser()
    const item = user.find((i) => i.path === real)
    if (!item) {
      if (this.list().some((i) => i.path === real)) throw new Error('This is protected by default and cannot be unprotected.')
      throw new Error('This path is not on the protected list.')
    }
    this.writeUser(user.filter((i) => i !== item))
    return item
  }

  /** The protected item that blocks deleting `target`, or null. */
  blocking(target: string): ProtectedItem | null {
    const t = realPath(target)
    return this.list().find((i) => isWithin(t, i.path) || isWithin(i.path, t)) ?? null
  }

  private readUser(): ProtectedItem[] {
    if (!existsSync(this.file)) return []
    try {
      const raw = JSON.parse(readFileSync(this.file, 'utf8')) as unknown
      return Array.isArray(raw) ? raw.filter((i): i is ProtectedItem => typeof i?.path === 'string' && i.source === 'user') : []
    } catch {
      // A broken list must never mean "nothing is protected": refuse to go on until it is fixed.
      throw new Error(`The protected list ${this.file} cannot be read; fix or remove it before deleting anything.`)
    }
  }

  private writeUser(items: ProtectedItem[]): void {
    atomicWriteFileSync(this.file, JSON.stringify(items, null, 2), { mode: 0o600 })
  }
}
