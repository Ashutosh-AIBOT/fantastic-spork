import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { deriveKeys, fromRecoveryCode, newMasterKey, recoveryCode, type VaultKeys } from './crypto'

/** The OS secure storage (Electron safeStorage in the app; a fake in tests). */
export interface KeyVault { encrypt(plain: string): string; decrypt(cipher: string): string }

/**
 * The vault master key, kept only encrypted by the OS secure storage in `<dir>/master.key`.
 * Lose this laptop and the recovery code is the only way back in — it is shown once, at creation.
 */
export class VaultKeyStore {
  private readonly file: string
  constructor(dir: string, private readonly os: KeyVault) { this.file = join(dir, 'master.key') }

  exists(): boolean { return existsSync(this.file) }

  /** Makes the key the first time; returns the recovery code to show the person exactly once. */
  create(): { recoveryCode: string; keyId: string } {
    if (this.exists()) throw new Error('This laptop already has a vault key.')
    const master = newMasterKey()
    this.save(master)
    return { recoveryCode: recoveryCode(master), keyId: deriveKeys(master).id }
  }

  /** Brings back an existing vault (e.g. on a new laptop) from its recovery code. */
  restoreFrom(code: string): { keyId: string } {
    if (this.exists()) throw new Error('This laptop already has a vault key; remove it first only if you are sure.')
    const master = fromRecoveryCode(code)
    this.save(master)
    return { keyId: deriveKeys(master).id }
  }

  keys(): VaultKeys {
    if (!this.exists()) throw new Error('No vault key yet: set up the vault first.')
    return deriveKeys(Buffer.from(this.os.decrypt(readFileSync(this.file, 'utf8').trim()), 'hex'))
  }

  private save(master: Buffer): void {
    atomicWriteFileSync(this.file, this.os.encrypt(master.toString('hex')), { mode: 0o600 })
  }
}
