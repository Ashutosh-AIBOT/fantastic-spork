import { join } from 'node:path'
import type { CardPath } from '../../shared/card-scope'
import type { KeyGrant } from '../../shared/card-keys'
import { IpcChannels } from '../../shared/ipc-contract'
import { handleInvoke } from '../ipc/handle'
import { KeyStore, type KeyCipher } from './store'

export { KeyStore, type KeyCipher } from './store'

let store: KeyStore | null = null
/** The app's key store (null before registerKeys ran). */
export const appKeys = (): KeyStore | null => store

/** The OS key store (Keychain / DPAPI / libsecret). Refuses when none is available: keys are never kept in plain text. */
async function osCipher(): Promise<KeyCipher> {
  const { safeStorage } = await import('electron')
  return {
    encrypt: (plain) => {
      if (!safeStorage.isEncryptionAvailable()) throw new Error('This computer has no secure key storage, so the key was not saved (keys are never kept in plain text).')
      return safeStorage.encryptString(plain).toString('base64')
    },
    decrypt: (cipher) => safeStorage.decryptString(Buffer.from(cipher, 'base64'))
  }
}

const isPath = (p: unknown): p is CardPath => Array.isArray(p) && p.length > 0 && p.every((s) => s && typeof (s as { id?: unknown }).id === 'string')
function cleanGrant(g: Partial<KeyGrant> | undefined): KeyGrant {
  if (!g || typeof g.cardId !== 'string' || !isPath(g.cardPath) || g.cardPath[g.cardPath.length - 1]!.id !== g.cardId) throw new Error('A key must be granted to a card (with its path).')
  const agents = Array.isArray(g.agents) && g.agents.length ? g.agents.filter((a) => ['xomni', 'openclaw', 'hermes', 'claude', 'any'].includes(a)) : ['any' as const]
  return { cardId: g.cardId, cardPath: g.cardPath as KeyGrant['cardPath'], includeChildren: g.includeChildren === true, agents }
}
const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** P16 "Keys & access" IPC. No channel ever returns a key's value. */
export async function registerKeys(userData: string, cipher?: KeyCipher): Promise<KeyStore> {
  const s = new KeyStore(join(userData, 'card-keys.json'), cipher ?? (await osCipher()))
  store = s
  handleInvoke(IpcChannels.KeysList, async (q: { path: CardPath }) => { try { if (!isPath(q?.path)) throw new Error('no card'); return ok(s.listFor(q.path)) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.KeysAdd, async (q: { label: string; service: string; value: string; grant: KeyGrant }) => { try { return ok(s.add({ label: String(q?.label ?? ''), service: String(q?.service ?? ''), value: String(q?.value ?? ''), grant: cleanGrant(q?.grant) })) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.KeysGrant, async (q: { id: string; grant: KeyGrant }) => { try { return ok(s.grant(String(q?.id), cleanGrant(q?.grant))) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.KeysRevoke, async (q: { id: string; cardId: string }) => { try { return ok(s.revoke(String(q?.id), String(q?.cardId))) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.KeysRemove, async (q: { id: string }) => { try { return ok(s.remove(String(q?.id))) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.KeysReplace, async (q: { id: string; value: string }) => { try { return ok(s.replaceValue(String(q?.id), String(q?.value ?? ''))) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.KeysReveal, async (q: { id: string; agent: string; allowed: boolean }) => { try { return ok(s.setReveal(String(q?.id), String(q?.agent), q?.allowed === true)) } catch (e) { return fail(e) } })
  return s
}
