import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { isInScope, type CardPath } from '../../shared/card-scope'
import type { KeyGrant, KeyView } from '../../shared/card-keys'
import { forgetKnownSecret, registerKnownSecret } from '../../shared/secrets'
import { atomicWriteFileSync } from '../storage/atomic-write'

/** Encrypts with the OS key store (Electron safeStorage). Must throw when no secure storage exists: never plain text. */
export interface KeyCipher { encrypt: (plain: string) => string; decrypt: (cipher: string) => string }

interface StoredKey {
  id: string; label: string; service: string; cipher: string; fingerprint: string
  addedAt: string; lastUsedAt: string | null; lastUsedBy: string | null
  grants: KeyGrant[]
  /** Agents the person approved for this key (first use asks; later uses are only logged). */
  approvedAgents: string[]
  /** Agents allowed to receive the value itself (off by default; the app normally uses the key on their behalf). */
  revealTo: string[]
}

/** A grant covers a card when it is the granted card, or (includeChildren) any card inside it. */
const covers = (g: KeyGrant, path: CardPath): boolean => (g.includeChildren ? isInScope(g.cardPath, path) : g.cardId === path[path.length - 1]?.id)

/**
 * P16 Keys & access. A key is added once and granted to cards; a card sees the keys granted to it, or to a card above
 * it with "include the cards inside it". The value is encrypted at rest, never returned to the page, masked in every
 * log, and only main uses it (or hands it to an agent the person allowed).
 */
export class KeyStore {
  constructor(private readonly file: string, private readonly cipher: KeyCipher, private readonly now: () => Date = () => new Date()) {
    for (const k of this.load()) { try { registerKnownSecret(this.cipher.decrypt(k.cipher)) } catch { /* unreadable on this machine */ } }
  }

  private load(): StoredKey[] {
    if (!existsSync(this.file)) return []
    try { const v = JSON.parse(readFileSync(this.file, 'utf8')) as unknown; return Array.isArray(v) ? (v as StoredKey[]) : [] } catch { return [] }
  }
  private save(all: StoredKey[]): void {
    mkdirSync(dirname(this.file), { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.file, JSON.stringify(all, null, 2), { mode: 0o600 })
  }
  private view(k: StoredKey, forPath?: CardPath): KeyView {
    const own = forPath ? k.grants.find((g) => g.cardId === forPath[forPath.length - 1]?.id) : undefined
    const via = forPath && !own ? k.grants.find((g) => covers(g, forPath)) : undefined
    return { id: k.id, label: k.label, service: k.service, fingerprint: k.fingerprint, addedAt: k.addedAt, lastUsedAt: k.lastUsedAt, lastUsedBy: k.lastUsedBy, grants: k.grants, approvedAgents: k.approvedAgents, revealTo: k.revealTo, inheritedFrom: via ? (via.cardPath[via.cardPath.length - 1]?.name ?? via.cardId) : null }
  }
  private find(all: StoredKey[], id: string): StoredKey {
    const k = all.find((x) => x.id === id)
    if (!k) throw new Error('No such key.')
    return k
  }

  /** Keys this card may use: its own grants and those inherited from a card above it. */
  listFor(path: CardPath): KeyView[] {
    return this.load().filter((k) => k.grants.some((g) => covers(g, path))).map((k) => this.view(k, path))
  }

  /** Main only (no IPC): every key of one service, e.g. the NVIDIA pool of Settings → AI. */
  listService(service: string): KeyView[] { return this.load().filter((k) => k.service === service).map((k) => this.view(k)) }
  /** Main only (no IPC): a service key's value, for the app's own calls (the NVIDIA pool). Null when unreadable. */
  serviceSecret(id: string, service: string): string | null {
    const k = this.load().find((x) => x.id === id && x.service === service)
    if (!k) return null
    try { return this.cipher.decrypt(k.cipher) } catch { return null }
  }

  add(input: { label: string; service: string; value: string; grant: KeyGrant }): KeyView {
    const value = input.value.trim()
    if (!input.label.trim()) throw new Error('Give the key a name.')
    if (value.length < 6) throw new Error('That does not look like a key (too short).')
    const cipher = this.cipher.encrypt(value) // throws when the OS has no secure storage: nothing is written
    const k: StoredKey = { id: randomUUID(), label: input.label.trim().slice(0, 80), service: input.service.trim().slice(0, 80), cipher, fingerprint: `…${value.slice(-4)}`, addedAt: this.now().toISOString(), lastUsedAt: null, lastUsedBy: null, grants: [input.grant], approvedAgents: [], revealTo: [] }
    registerKnownSecret(value)
    this.save([...this.load(), k])
    return this.view(k, input.grant.cardPath)
  }

  replaceValue(id: string, value: string): KeyView {
    const all = this.load(); const k = this.find(all, id)
    if (value.trim().length < 6) throw new Error('That does not look like a key (too short).')
    try { forgetKnownSecret(this.cipher.decrypt(k.cipher)) } catch { /* old value unreadable */ }
    k.cipher = this.cipher.encrypt(value.trim()); k.fingerprint = `…${value.trim().slice(-4)}`; k.approvedAgents = []
    registerKnownSecret(value.trim())
    this.save(all)
    return this.view(k)
  }

  grant(id: string, grant: KeyGrant): KeyView {
    const all = this.load(); const k = this.find(all, id)
    k.grants = [...k.grants.filter((g) => g.cardId !== grant.cardId), grant]
    this.save(all)
    return this.view(k, grant.cardPath)
  }

  /** Removes one card's grant; the key itself stays (other cards may still use it). */
  revoke(id: string, cardId: string): KeyView {
    const all = this.load(); const k = this.find(all, id)
    k.grants = k.grants.filter((g) => g.cardId !== cardId)
    this.save(all)
    return this.view(k)
  }

  remove(id: string): boolean {
    const all = this.load(); const k = all.find((x) => x.id === id)
    if (!k) return false
    try { forgetKnownSecret(this.cipher.decrypt(k.cipher)) } catch { /* fine */ }
    this.save(all.filter((x) => x.id !== id))
    return true
  }

  setReveal(id: string, agent: string, allowed: boolean): KeyView {
    const all = this.load(); const k = this.find(all, id)
    k.revealTo = allowed ? [...new Set([...k.revealTo, agent])] : k.revealTo.filter((a) => a !== agent)
    this.save(all)
    return this.view(k)
  }

  /** After the person approved an agent's first use. */
  approveAgent(id: string, agent: string): KeyView {
    const all = this.load(); const k = this.find(all, id)
    k.approvedAgents = [...new Set([...k.approvedAgents, agent])]
    this.save(all)
    return this.view(k)
  }

  /**
   * For main only: the value, when `path` is covered by a grant for `agent` and the agent was approved for this key.
   * Records the use. Throws a reason otherwise (out of scope / agent not allowed / needs approval).
   */
  useFor(id: string, path: CardPath, agent: string): { value: string; key: KeyView } {
    const all = this.load(); const k = this.find(all, id)
    const g = k.grants.find((x) => covers(x, path))
    if (!g) throw new Error('out_of_scope: this key is not granted to this card')
    if (!g.agents.includes('any') && !(g.agents as string[]).includes(agent)) throw new Error(`agent_not_allowed: ${agent} may not use this key on this card`)
    if (!k.approvedAgents.includes(agent)) throw new Error(`needs_approval: ${agent} has not used "${k.label}" before; call request_key_access and wait for the person's approval`)
    k.lastUsedAt = this.now().toISOString(); k.lastUsedBy = agent
    this.save(all)
    return { value: this.cipher.decrypt(k.cipher), key: this.view(k, path) }
  }
}
