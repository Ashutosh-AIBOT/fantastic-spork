import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { deriveKeys, fromRecoveryCode, newMasterKey, objectId, open, openVerified, recoveryCode, seal } from '../../../src/main/data-vault/crypto'
import { prepare, redact, refusedPath } from '../../../src/main/data-vault/guard'
import { LocalBackend } from '../../../src/main/data-vault/backends'
import { VaultKeyStore } from '../../../src/main/data-vault/key-store'
import { CHUNK, DataVault } from '../../../src/main/data-vault/vault'

let dir = ''
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'vault-')) })
afterEach(() => rmSync(dir, { recursive: true, force: true }))
const keys = deriveKeys(Buffer.alloc(32, 7))
const GH = 'ghp_' + 'A'.repeat(36)

describe('vault crypto', () => {
  it('round-trips, and refuses tampered bytes or another key', () => {
    const s = seal(keys, Buffer.from('hello'))
    expect(open(keys, s).toString()).toBe('hello')
    const bad = Buffer.from(s); bad[bad.length - 1]! ^= 1
    expect(() => open(keys, bad)).toThrow('changed')
    expect(() => open(deriveKeys(Buffer.alloc(32, 8)), s)).toThrow('changed')
    expect(seal(keys, Buffer.from('hello')).equals(s)).toBe(false) // fresh nonce every time
  })
  it('names objects by a keyed hash and checks the name on open', () => {
    const id = objectId(keys, Buffer.from('x'))
    expect(id).toMatch(/^[0-9a-f]{64}$/)
    expect(objectId(deriveKeys(Buffer.alloc(32, 8)), Buffer.from('x'))).not.toBe(id)
    expect(() => openVerified(keys, objectId(keys, Buffer.from('y')), seal(keys, Buffer.from('x')))).toThrow('does not match')
  })
  it('turns the master key into a recovery code and back', () => {
    const m = newMasterKey()
    const code = recoveryCode(m)
    expect(code).toMatch(/^([0-9a-f]{8}-){7}[0-9a-f]{8}$/)
    expect(fromRecoveryCode(code.toUpperCase()).equals(m)).toBe(true)
    expect(() => fromRecoveryCode('abc')).toThrow('64')
  })
})

describe('what never leaves the laptop', () => {
  it('refuses key and credential files by name or folder', () => {
    for (const p of ['/h/proj/.env', '/h/proj/.env.local', '/h/.ssh/config', '/h/id_ed25519', '/h/cert.pem', '/h/.config/gh/hosts.yml', '/h/.cosmic-mcp.token', '/h/Chrome/Cookies', '/h/.npmrc']) expect(refusedPath(p), p).not.toBeNull()
    expect(refusedPath('/h/.cosmic-security/morning/2026-11-26.json')).toBeNull()
  })
  it('redacts live credentials inside text before encryption', () => {
    const r = redact(`push with ${GH} and hf_${'b'.repeat(34)} ok`)
    expect(r).toEqual({ text: 'push with [REDACTED] and [REDACTED] ok', count: 2 })
    expect(prepare('/h/log.txt', Buffer.from(`token=${GH}`))).toMatchObject({ ok: true, redacted: 1 })
    expect(prepare('/h/a/.env', Buffer.from('x'))).toMatchObject({ ok: false })
  })
})

describe('DataVault on a local folder', () => {
  it('backs up, dedupes, lists, verifies and restores byte-for-byte; the store holds nothing readable', async () => {
    const store = new LocalBackend(join(dir, 'store'))
    const v = new DataVault(keys, [store], () => new Date('2026-11-26T12:00:00Z'))
    const big = Buffer.alloc(CHUNK * 2 + 10, 1)
    const r1 = await v.backup([{ path: 'logs/app.log', bytes: Buffer.from(`started; key ${GH}`) }, { path: 'reports/big.bin', bytes: big }, { path: 'proj/.env', bytes: Buffer.from('SECRET=1') }, { path: 'empty.txt', bytes: Buffer.alloc(0) }], 'nightly')
    expect(r1.refused).toEqual([{ path: 'proj/.env', why: 'it is a environment file (.env)' }])
    expect(r1.redacted).toBe(1)
    expect(r1.snapshot).toMatchObject({ files: 3, label: 'nightly' })
    // big file = 2 identical full chunks + 1 tail → 2 unique chunk objects; + log + empty + manifest + index
    expect(r1.uploaded[store.label]).toBe(5)
    const r2 = await v.backup([{ path: 'reports/big.bin', bytes: big }], 'again')
    expect(r2.uploaded[store.label]).toBe(1) // only the new manifest: chunks are deduplicated
    expect((await v.snapshotsOn()).map((s) => s.label)).toEqual(['nightly', 'again'])
    const everything = readdirSync(join(dir, 'store', 'objects'), { recursive: true }).filter((f) => String(f).endsWith('.b64')).map((f) => Buffer.from(readFileSync(join(dir, 'store', 'objects', String(f)), 'utf8'), 'base64').toString('latin1')).join('')
    for (const leak of ['started', 'logs/app.log', 'nightly', 'SECRET', 'ghp_']) expect(everything).not.toContain(leak)
    expect(await v.verify(r1.snapshot.id)).toEqual({ ok: true, checked: 4, problems: [] })
    const out = join(dir, 'restored')
    expect(await v.restore(r1.snapshot.id, out)).toEqual({ files: 3, bytes: big.length + `started; key [REDACTED]`.length })
    expect(readFileSync(join(out, 'logs/app.log'), 'utf8')).toBe('started; key [REDACTED]')
    expect(readFileSync(join(out, 'reports/big.bin')).equals(big)).toBe(true)
    await expect(v.restore(r1.snapshot.id, out)).rejects.toThrow('empty folder')
  })

  it('notices a damaged object, and another key cannot read the snapshots', async () => {
    const store = new LocalBackend(join(dir, 'store'))
    const v = new DataVault(keys, [store])
    const { snapshot } = await v.backup([{ path: 'a.txt', bytes: Buffer.from('aaaa') }], 's')
    const chunkId = (await v.manifest(snapshot.id)).files[0]!.chunks[0]!
    const p = join(dir, 'store', 'objects', chunkId.slice(0, 2), `${chunkId}.b64`)
    const raw = Buffer.from(readFileSync(p, 'utf8'), 'base64'); raw[raw.length - 1]! ^= 1; writeFileSync(p, raw.toString('base64'))
    expect((await v.verify(snapshot.id)).ok).toBe(false)
    expect(await new DataVault(deriveKeys(Buffer.alloc(32, 9)), [store]).snapshotsOn()).toEqual([])
  })

  it('refuses restore paths that climb out of the target folder', async () => {
    const store = new LocalBackend(join(dir, 'store'))
    const v = new DataVault(keys, [store])
    const { snapshot } = await v.backup([{ path: '../../etc/evil', bytes: Buffer.from('x') }], 's')
    await expect(v.restore(snapshot.id, join(dir, 'out'))).rejects.toThrow('Unsafe path')
  })
})

describe('vault key store', () => {
  it('keeps the master key only encrypted by OS storage, shows the recovery code once, and restores from it', () => {
    const os = { encrypt: (s: string) => Buffer.from(s).toString('base64').split('').reverse().join(''), decrypt: (c: string) => Buffer.from(c.split('').reverse().join(''), 'base64').toString() }
    const ks = new VaultKeyStore(join(dir, 'k1'), os)
    const { recoveryCode: code, keyId } = ks.create()
    expect(readFileSync(join(dir, 'k1', 'master.key'), 'utf8')).not.toContain(code.replace(/-/g, '').slice(0, 16))
    expect(() => ks.create()).toThrow('already')
    expect(ks.keys().id).toBe(keyId)
    expect(new VaultKeyStore(join(dir, 'k2'), os).restoreFrom(code).keyId).toBe(keyId)
  })
})
