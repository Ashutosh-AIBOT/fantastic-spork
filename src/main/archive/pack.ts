import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { brotliCompressSync, brotliDecompressSync, constants as Z } from 'node:zlib'
import { open, seal, type VaultKeys } from '../data-vault'

/**
 * An archive pack (plan v4 §U): old records sealed for long-term storage on GitHub, on top of the vault's encryption.
 *  1. Envelope keys: every pack has its own random 256-bit data key; only that key, wrapped by the vault master key
 *     (AES-256-GCM, fresh nonce), is stored with it. One pack's key exposes nothing else.
 *  2. Key commitment: HMAC-SHA256(data key, pack id) in the header, so a wrong key can never "successfully" open a
 *     pack (AES-GCM alone is not key-committing).
 *  3. Hidden size: the compressed body is padded with random bytes to a fixed bucket (1 / 4 / 16 / 48 MB).
 *  4. The header (a keyed hash of the pack id, the commitment, the wrapped key) is authenticated as the body's additional data, so a single changed byte,
 *     a swapped header or a pack renamed to another id fails to open.
 * Format: "CAP1" | u32 header length | header JSON | 12-byte nonce | 16-byte tag | body.
 */
const MAGIC = Buffer.from('CAP1')
const NONCE = 12
const TAG = 16
export const BUCKETS = [1, 4, 16, 48].map((mb) => mb * 1024 * 1024)
export const MAX_PACK_BYTES = BUCKETS.at(-1)! - 64 * 1024

/** `id` is a keyed hash of the pack id: the header never shows which site or month a pack holds. */
interface Header { v: 1; id: string; commit: string; wrapped: string }
const idOf = (keys: VaultKeys, packId: string): string => createHmac('sha256', keys.mac).update(`cosmic-archive/id/v1|${packId}`).digest('hex')

const commitOf = (dk: Buffer, packId: string): Buffer => createHmac('sha256', dk).update(`cosmic-archive/commit/v1|${packId}`).digest()

/** The smallest bucket that holds `n` bytes (+ the 4-byte length). */
export function bucketFor(n: number): number {
  const b = BUCKETS.find((x) => x >= n + 4)
  if (!b) throw new Error(`A pack can hold at most ${MAX_PACK_BYTES} bytes after compression; split it.`)
  return b
}

function pad(data: Buffer): Buffer {
  const size = bucketFor(data.length)
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  return Buffer.concat([len, data, randomBytes(size - 4 - data.length)])
}
function unpad(p: Buffer): Buffer {
  const n = p.readUInt32BE(0)
  if (n > p.length - 4) throw new Error('This pack is damaged (bad length).')
  return p.subarray(4, 4 + n)
}

/** Seals records (any JSON values) into one pack. */
export function sealPack(keys: VaultKeys, packId: string, records: readonly unknown[]): { sealed: Buffer; plainBytes: number } {
  if (!/^[\w.:-]{1,120}$/.test(packId)) throw new Error('bad pack id')
  const plain = Buffer.from(records.map((r) => JSON.stringify(r)).join('\n'), 'utf8')
  const body = pad(brotliCompressSync(plain, { params: { [Z.BROTLI_PARAM_QUALITY]: 9 } }))
  const dk = randomBytes(32)
  const header: Header = { v: 1, id: idOf(keys, packId), commit: commitOf(dk, packId).toString('hex'), wrapped: seal(keys, dk).toString('base64') }
  const hb = Buffer.from(JSON.stringify(header), 'utf8')
  const hl = Buffer.alloc(4); hl.writeUInt32BE(hb.length)
  const aad = Buffer.concat([MAGIC, hl, hb])
  const nonce = randomBytes(NONCE)
  const c = createCipheriv('aes-256-gcm', dk, nonce); c.setAAD(aad)
  const enc = Buffer.concat([c.update(body), c.final()])
  dk.fill(0)
  return { sealed: Buffer.concat([aad, nonce, c.getAuthTag(), enc]), plainBytes: plain.length }
}

/** Opens a pack: checks its name, unwraps and checks the key (commitment), authenticates and decrypts, unpads. */
export function openPack(keys: VaultKeys, packId: string, sealed: Buffer): unknown[] {
  if (sealed.length < 8 || !sealed.subarray(0, 4).equals(MAGIC)) throw new Error('Not a Cosmic archive pack.')
  const hlen = sealed.readUInt32BE(4)
  if (hlen > 64 * 1024 || 8 + hlen + NONCE + TAG > sealed.length) throw new Error('This pack is damaged (bad header).')
  const aad = sealed.subarray(0, 8 + hlen)
  let h: Header
  try { h = JSON.parse(sealed.subarray(8, 8 + hlen).toString('utf8')) as Header } catch { throw new Error('This pack is damaged (bad header).') }
  if (h.v !== 1 || h.id !== idOf(keys, packId)) throw new Error(`This is not pack ${packId}: it cannot be trusted.`)
  const dk = open(keys, Buffer.from(h.wrapped, 'base64')) // throws on a wrong vault key or a changed wrapped key
  const want = Buffer.from(h.commit, 'hex'); const got = commitOf(dk, packId)
  if (want.length !== got.length || !timingSafeEqual(want, got)) throw new Error('The pack key does not match its commitment: it cannot be trusted.')
  const nonce = sealed.subarray(8 + hlen, 8 + hlen + NONCE)
  const tag = sealed.subarray(8 + hlen + NONCE, 8 + hlen + NONCE + TAG)
  const d = createDecipheriv('aes-256-gcm', dk, nonce); d.setAAD(aad); d.setAuthTag(tag)
  let body: Buffer
  try { body = Buffer.concat([d.update(sealed.subarray(8 + hlen + NONCE + TAG)), d.final()]) } catch { throw new Error('This pack was changed: it cannot be trusted.') } finally { dk.fill(0) }
  const text = brotliDecompressSync(unpad(body)).toString('utf8')
  return text ? text.split('\n').map((l) => JSON.parse(l) as unknown) : []
}
