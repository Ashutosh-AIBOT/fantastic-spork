import { createHmac } from 'node:crypto'
import { existsSync, readdirSync } from 'node:fs'
import { isAbsolute, join, normalize, sep } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import type { Backend } from './backends'
import { objectId, open, openVerified, seal, type VaultKeys } from './crypto'
import { prepare } from './guard'

export const CHUNK = 4 * 1024 * 1024
const BATCH = 16

export interface VaultItem { path: string; bytes: Buffer }
interface ManifestFile { path: string; size: number; chunks: string[]; redacted: number }
export interface Manifest { v: 1; createdAt: string; label: string; keyId: string; files: ManifestFile[] }
export interface SnapshotRef { id: string; createdAt: string; label: string; files: number; bytes: number }
export interface BackupResult { snapshot: SnapshotRef; refused: Array<{ path: string; why: string }>; redacted: number; uploaded: Record<string, number> }

/** The one index object: a fixed keyed name that only this key can compute, overwritten on each backup. */
const indexId = (keys: VaultKeys): string => createHmac('sha256', keys.mac).update('cosmic-vault/index/v1').digest('hex')

/** Encrypted, deduplicated snapshots of files to one or more storage places. */
export class DataVault {
  constructor(private readonly keys: VaultKeys, private readonly backends: readonly Backend[], private readonly now: () => Date = () => new Date()) {
    if (!backends.length) throw new Error('No storage place is set up.')
  }

  async backup(items: readonly VaultItem[], label: string): Promise<BackupResult> {
    const refused: BackupResult['refused'] = []
    const objects = new Map<string, Buffer>()
    const files: ManifestFile[] = []
    let redacted = 0
    for (const it of items) {
      const p = prepare(it.path, it.bytes)
      if (!p.ok) { refused.push({ path: it.path, why: p.why }); continue }
      redacted += p.redacted
      const chunks: string[] = []
      for (let i = 0; i < Math.max(1, p.bytes.length); i += CHUNK) {
        const part = p.bytes.subarray(i, i + CHUNK)
        const id = objectId(this.keys, part)
        if (!objects.has(id)) objects.set(id, seal(this.keys, part))
        chunks.push(id)
      }
      files.push({ path: it.path, size: p.bytes.length, chunks, redacted: p.redacted })
    }
    const manifest: Manifest = { v: 1, createdAt: this.now().toISOString(), label: label.slice(0, 120), keyId: this.keys.id, files }
    const mPlain = Buffer.from(JSON.stringify(manifest))
    const mId = objectId(this.keys, mPlain)
    objects.set(mId, seal(this.keys, mPlain))
    const snapshot: SnapshotRef = { id: mId, createdAt: manifest.createdAt, label: manifest.label, files: files.length, bytes: files.reduce((s, f) => s + f.size, 0) }

    const uploaded: Record<string, number> = {}
    for (const b of this.backends) {
      const have = await b.list()
      const fresh = [...objects].filter(([id]) => !have.has(id)).map(([id, sealed]) => ({ id, sealed }))
      for (let i = 0; i < fresh.length; i += BATCH) await b.putMany(fresh.slice(i, i + BATCH), `cosmic vault: ${fresh.length} object(s)`)
      const index = [...(await this.snapshotsOn(b)).filter((s) => s.id !== mId), snapshot]
      await b.putMany([{ id: indexId(this.keys), sealed: seal(this.keys, Buffer.from(JSON.stringify(index))) }], 'cosmic vault: index')
      uploaded[b.label] = fresh.length
    }
    return { snapshot, refused, redacted, uploaded }
  }

  /** Snapshots stored on a backend, oldest first ([] when none yet). */
  async snapshotsOn(b: Backend = this.backends[0]!): Promise<SnapshotRef[]> {
    const id = indexId(this.keys)
    if (!(await b.list()).has(id)) return []
    return JSON.parse(open(this.keys, await b.get(id)).toString('utf8')) as SnapshotRef[]
  }

  async manifest(snapshotId: string, b: Backend = this.backends[0]!): Promise<Manifest> {
    const m = JSON.parse(openVerified(this.keys, snapshotId, await b.get(snapshotId)).toString('utf8')) as Manifest
    if (m.keyId !== this.keys.id) throw new Error('This snapshot was made with another vault key.')
    return m
  }

  /** Downloads, checks and decrypts a snapshot into an empty folder; never overwrites anything. */
  async restore(snapshotId: string, dest: string, b: Backend = this.backends[0]!): Promise<{ files: number; bytes: number }> {
    if (existsSync(dest) && readdirSync(dest).length) throw new Error('Restore needs an empty folder, so nothing is overwritten.')
    const m = await this.manifest(snapshotId, b)
    let bytes = 0
    for (const f of m.files) {
      const rel = normalize(f.path.replace(/^[a-zA-Z]:/, '').replace(/^[\\/]+/, ''))
      if (isAbsolute(rel) || rel.split(sep).includes('..')) throw new Error(`Unsafe path in snapshot: ${f.path}`)
      const parts = await Promise.all(f.chunks.map(async (id) => openVerified(this.keys, id, await b.get(id))))
      const data = Buffer.concat(parts).subarray(0, f.size)
      const out = join(dest, rel)
      if (existsSync(out)) throw new Error(`Restore stopped: ${rel} appears twice in the snapshot.`)
      atomicWriteFileSync(out, data, { mode: 0o600 })
      bytes += data.length
    }
    return { files: m.files.length, bytes }
  }

  /** Re-downloads every object of a snapshot and checks each one; reports what is missing or damaged. */
  async verify(snapshotId: string, b: Backend = this.backends[0]!): Promise<{ ok: boolean; checked: number; problems: string[] }> {
    const problems: string[] = []
    let m: Manifest
    try { m = await this.manifest(snapshotId, b) } catch (e) { return { ok: false, checked: 0, problems: [`manifest: ${(e as Error).message}`] } }
    const ids = [...new Set(m.files.flatMap((f) => f.chunks))]
    for (const id of ids) { try { openVerified(this.keys, id, await b.get(id)) } catch (e) { problems.push(`${id.slice(0, 12)}: ${(e as Error).message}`) } }
    return { ok: problems.length === 0, checked: ids.length, problems }
  }
}
