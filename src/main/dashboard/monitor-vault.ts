// Encrypts manual Slack tokens with the OS keychain (Electron safeStorage), loaded lazily so tests need no Electron.
/** Lazy safeStorage import so constructor stays sync (matches existing seams). */
export interface EncryptedVault {
  encrypt(plain: string): string
  decrypt(b64: string): string
}


let vault: EncryptedVault | null = null

export async function getVaultOverride(override: EncryptedVault | null): Promise<EncryptedVault> {
  if (override) return override
  if (!vault) {
    const { safeStorage } = (await import('electron')) as typeof import('electron')
    vault = {
      encrypt: (plain) => safeStorage.encryptString(plain).toString('base64'),
      decrypt: (b64) => safeStorage.decryptString(Buffer.from(b64, 'base64'))
    }
  }
  return vault
}
