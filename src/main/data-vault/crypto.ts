import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * Everything leaves this laptop encrypted (AES-256-GCM, a fresh 96-bit nonce per object) and is named by a keyed
 * hash, so a storage place — even a public repo — sees only random-looking names and bytes: no file names, no
 * contents, and it cannot confirm whether we stored a file it already knows.
 */
const MAGIC = Buffer.from('CV1')
const NONCE = 12
const TAG = 16

export interface VaultKeys { enc: Buffer; mac: Buffer; /** Short public fingerprint, to tell keys apart without revealing them. */ id: string }

/** Derives the encryption and naming keys from the 32-byte master key (HKDF-SHA256). */
export function deriveKeys(master: Buffer): VaultKeys {
  if (master.length !== 32) throw new Error('The vault master key must be 32 bytes.')
  const enc = Buffer.from(hkdfSync('sha256', master, Buffer.alloc(0), 'cosmic-vault/enc/v1', 32))
  const mac = Buffer.from(hkdfSync('sha256', master, Buffer.alloc(0), 'cosmic-vault/mac/v1', 32))
  const id = createHmac('sha256', mac).update('key-id').digest('hex').slice(0, 12)
  return { enc, mac, id }
}

export const newMasterKey = (): Buffer => randomBytes(32)

/** The name an object is stored under: HMAC of its plaintext, so equal data is stored once (deduplication). */
export const objectId = (keys: VaultKeys, plain: Buffer): string => createHmac('sha256', keys.mac).update(plain).digest('hex')

export function seal(keys: VaultKeys, plain: Buffer): Buffer {
  const nonce = randomBytes(NONCE)
  const c = createCipheriv('aes-256-gcm', keys.enc, nonce)
  c.setAAD(MAGIC)
  const body = Buffer.concat([c.update(plain), c.final()])
  return Buffer.concat([MAGIC, nonce, c.getAuthTag(), body])
}

/** Decrypts and authenticates; throws on any change to the bytes (tampering or the wrong key). */
export function open(keys: VaultKeys, sealed: Buffer): Buffer {
  if (sealed.length < MAGIC.length + NONCE + TAG || !sealed.subarray(0, 3).equals(MAGIC)) throw new Error('Not a Cosmic vault object.')
  const nonce = sealed.subarray(3, 3 + NONCE)
  const tag = sealed.subarray(3 + NONCE, 3 + NONCE + TAG)
  const d = createDecipheriv('aes-256-gcm', keys.enc, nonce)
  d.setAAD(MAGIC)
  d.setAuthTag(tag)
  try { return Buffer.concat([d.update(sealed.subarray(3 + NONCE + TAG)), d.final()]) } catch { throw new Error('This object was changed or was made with another key; it cannot be trusted.') }
}

/** Opens an object and checks it really is the object with that name. */
export function openVerified(keys: VaultKeys, id: string, sealed: Buffer): Buffer {
  const plain = open(keys, sealed)
  const want = Buffer.from(id, 'hex'); const got = Buffer.from(objectId(keys, plain), 'hex')
  if (want.length !== got.length || !timingSafeEqual(want, got)) throw new Error(`Object ${id.slice(0, 12)} does not match its name.`)
  return plain
}

/** The recovery code the person writes down: the master key as 8 groups of 8 hex characters. */
export const recoveryCode = (master: Buffer): string => master.toString('hex').match(/.{8}/g)!.join('-')
export function fromRecoveryCode(code: string): Buffer {
  const hex = code.replace(/[^0-9a-f]/gi, '').toLowerCase()
  if (hex.length !== 64) throw new Error('A recovery code has 64 hexadecimal characters.')
  return Buffer.from(hex, 'hex')
}
