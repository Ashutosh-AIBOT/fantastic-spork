import { join } from 'node:path'
import { isSafeId } from '../../shared/isolation'
import { atomicWriteFile } from '../storage/atomic-write'
import { readJsonSafe } from '../storage/read-json'
import { log } from '../logging'
import { maskKey } from './ai-settings-store'

export interface KeyVault {
  encrypt(plain: string): string
  decrypt(cipher: string): string
}

interface TabKeyFile {
  version: 1
  keys: Record<string, { enc: string; updatedAt: string }>
}

const slot = (projectId: string, tabId: string): string => `${projectId}|${tabId}`
const isFile = (v: unknown): v is TabKeyFile =>
  typeof v === 'object' && v !== null && typeof (v as TabKeyFile).keys === 'object' && (v as TabKeyFile).keys !== null

/** API keys set on one tab of one project card. Encrypted at rest, file readable only by the user. */
export class TabKeyStore {
  private readonly file: string
  private queue: Promise<unknown> = Promise.resolve()

  constructor(rootDir: string, private readonly vault: KeyVault, private readonly now: () => Date = () => new Date()) {
    this.file = join(rootDir, 'tab-keys.json')
  }

  private read(): Promise<TabKeyFile> {
    return readJsonSafe<TabKeyFile>(this.file, () => ({ version: 1, keys: {} }), {
      isValid: isFile,
      onProblem: (p) => log.warn('tab key file problem; starting empty', p)
    })
  }

  private mutate<T>(fn: (data: TabKeyFile) => T): Promise<T> {
    const run = async (): Promise<T> => {
      const data = await this.read()
      const out = fn(data)
      await atomicWriteFile(this.file, JSON.stringify(data, null, 2), { mode: 0o600 })
      return out
    }
    const next = this.queue.then(run, run)
    this.queue = next.catch(() => undefined)
    return next
  }

  private check(projectId: string, tabId: string): void {
    if (!isSafeId(projectId) || !isSafeId(tabId)) throw new Error('Invalid project or tab id.')
  }

  /** The raw key for this tab, or null. Main process only. */
  async get(projectId: string, tabId: string): Promise<string | null> {
    if (!isSafeId(projectId) || !isSafeId(tabId)) return null
    const entry = (await this.read()).keys[slot(projectId, tabId)]
    if (!entry) return null
    try { return this.vault.decrypt(entry.enc) } catch { return null }
  }

  /** Set the key; a blank value or null removes it. */
  async set(projectId: string, tabId: string, key: string | null): Promise<void> {
    this.check(projectId, tabId)
    const clean = typeof key === 'string' ? key.replace(/[\r\n]/g, '').trim() : ''
    await this.mutate((d) => {
      if (clean) d.keys[slot(projectId, tabId)] = { enc: this.vault.encrypt(clean), updatedAt: this.now().toISOString() }
      else delete d.keys[slot(projectId, tabId)]
    })
  }

  /** Masked view for the UI: which tabs of a card have a key, never the key itself. */
  async list(projectId: string): Promise<Array<{ tabId: string; mask: string | null; updatedAt: string }>> {
    const out: Array<{ tabId: string; mask: string | null; updatedAt: string }> = []
    for (const [k, v] of Object.entries((await this.read()).keys)) {
      const [pid, tabId] = k.split('|')
      if (pid !== projectId) continue
      let mask: string | null = null
      try { mask = maskKey(this.vault.decrypt(v.enc)) } catch { mask = null }
      out.push({ tabId, mask, updatedAt: v.updatedAt })
    }
    return out
  }

  /** Remove every tab key of a card (card deleted). */
  async clearProject(projectId: string): Promise<void> {
    await this.mutate((d) => { for (const k of Object.keys(d.keys)) if (k.startsWith(`${projectId}|`)) delete d.keys[k] })
  }
}
