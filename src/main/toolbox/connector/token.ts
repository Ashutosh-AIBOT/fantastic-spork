import { existsSync, readFileSync, rmSync } from 'node:fs'
import { atomicWriteFileSync } from '../../storage/atomic-write'

export interface Cipher { encrypt: (plain: string) => string; decrypt: (cipher: string) => string }
/** The GitHub token, encrypted with the OS key store and kept in one 0600 file on this computer. It is only ever read back inside the main process. */
export function createTokenStore(file: string, cipher: Cipher): { has: () => boolean; get: () => string | null; set: (t: string) => void; clear: () => void } {
  return {
    has: () => existsSync(file),
    get: () => { try { return existsSync(file) ? cipher.decrypt(readFileSync(file, 'utf8')) : null } catch { return null } },
    set: (t) => { const v = t.trim(); if (v.length < 8 || v.length > 400 || /\s/.test(v)) throw new Error('That does not look like a token.'); atomicWriteFileSync(file, cipher.encrypt(v), { mode: 0o600 }) },
    clear: () => { try { rmSync(file, { force: true }) } catch { /* already gone */ } }
  }
}
