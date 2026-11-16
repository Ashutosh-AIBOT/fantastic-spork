import { safeStorage } from 'electron'
import type { KeyVault } from '../dashboard/tab-key-store'

/** Encrypts keys with the operating system's secure storage. Refuses to store a key when that is unavailable. */
export function electronVault(): KeyVault {
  return {
    encrypt(plain) {
      if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure storage is not available on this machine, so the key was not saved.')
      return safeStorage.encryptString(plain).toString('base64')
    },
    decrypt: (cipher) => safeStorage.decryptString(Buffer.from(cipher, 'base64'))
  }
}
