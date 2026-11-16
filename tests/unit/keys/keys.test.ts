import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveKeyLevel } from '../../../src/shared/keys'
import { TabKeyStore } from '../../../src/main/dashboard/tab-key-store'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

describe('resolveKeyLevel: tab, then card, then global', () => {
  const T = 'tab-key-FAKE', C = 'card-key-FAKE', G = 'global-key-FAKE'
  it('picks the most specific key that is set', () => {
    expect(resolveKeyLevel({ tab: T, card: C, global: G })).toEqual({ level: 'tab', key: T })
    expect(resolveKeyLevel({ card: C, global: G })).toEqual({ level: 'card', key: C })
    expect(resolveKeyLevel({ global: G })).toEqual({ level: 'global', key: G })
    expect(resolveKeyLevel({})).toEqual({ level: 'none', key: null })
  })
  it('blank, whitespace and null count as not set, so the next level is used', () => {
    expect(resolveKeyLevel({ tab: '   ', card: null, global: G }).level).toBe('global')
    expect(resolveKeyLevel({ tab: '\n', card: '', global: undefined }).level).toBe('none')
  })
  it('trims whitespace and newlines around a key', () => {
    expect(resolveKeyLevel({ tab: '  abc\n' }).key).toBe('abc')
  })
})

describe('TabKeyStore', () => {
  let dir: string
  const vault = { encrypt: (s: string) => `enc:${Buffer.from(s).toString('base64')}`, decrypt: (c: string) => { if (!c.startsWith('enc:')) throw new Error('bad'); return Buffer.from(c.slice(4), 'base64').toString() } }
  beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'tabkeys-')) })
  afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

  it('stores a key per tab, encrypted on disk, readable only through get', async () => {
    const s = new TabKeyStore(dir, vault)
    await s.set('card1', 'tabA', 'nvapi-FAKEFAKEFAKE0000')
    expect(await s.get('card1', 'tabA')).toBe('nvapi-FAKEFAKEFAKE0000')
    expect(await s.get('card1', 'tabB')).toBeNull()
    expect(await readFile(join(dir, 'tab-keys.json'), 'utf8')).not.toContain('nvapi-FAKEFAKEFAKE0000')
  })
  it.skipIf(process.platform === 'win32')('the file is private to the user', async () => {
    await new TabKeyStore(dir, vault).set('c', 't', 'k')
    expect((await stat(join(dir, 'tab-keys.json'))).mode & 0o777).toBe(0o600)
  })
  it('a blank value removes the key; keys of other tabs and cards stay', async () => {
    const s = new TabKeyStore(dir, vault)
    await s.set('c1', 't1', 'a'); await s.set('c1', 't2', 'b'); await s.set('c2', 't1', 'c')
    await s.set('c1', 't1', '  ')
    expect(await s.get('c1', 't1')).toBeNull()
    expect(await s.get('c1', 't2')).toBe('b'); expect(await s.get('c2', 't1')).toBe('c')
  })
  it('lists masked keys for one card only and never the key', async () => {
    const s = new TabKeyStore(dir, vault)
    await s.set('c1', 't1', 'nvapi-FAKEFAKE0000abcd'); await s.set('c2', 't9', 'zzzzzzzzzzzz')
    const list = await s.list('c1')
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ tabId: 't1', mask: '••••abcd' })
    expect(JSON.stringify(list)).not.toContain('FAKEFAKE0000')
  })
  it('clearProject removes all tab keys of a card', async () => {
    const s = new TabKeyStore(dir, vault)
    await s.set('c1', 't1', 'a'); await s.set('c1', 't2', 'b'); await s.set('c2', 't1', 'c')
    await s.clearProject('c1')
    expect(await s.list('c1')).toEqual([]); expect(await s.get('c2', 't1')).toBe('c')
  })
  it('refuses unsafe ids on write and returns null on read', async () => {
    const s = new TabKeyStore(dir, vault)
    await expect(s.set('../x', 't', 'k')).rejects.toThrow(/Invalid/)
    expect(await s.get('a.b', 't')).toBeNull()
  })
  it('many simultaneous writes keep every key and a valid file', async () => {
    const s = new TabKeyStore(dir, vault)
    await Promise.all(Array.from({ length: 20 }, (_, i) => s.set('c', `t${i}`, `k${i}`)))
    for (let i = 0; i < 20; i++) expect(await s.get('c', `t${i}`)).toBe(`k${i}`)
  })
  it('a corrupt file is set aside and the store starts empty', async () => {
    await writeFile(join(dir, 'tab-keys.json'), '{oops')
    const s = new TabKeyStore(dir, vault)
    expect(await s.get('c', 't')).toBeNull()
    await s.set('c', 't', 'k')
    expect(await s.get('c', 't')).toBe('k')
  })
  it('a key that cannot be decrypted is treated as not set', async () => {
    const s = new TabKeyStore(dir, vault)
    await s.set('c', 't', 'k')
    const broken = new TabKeyStore(dir, { encrypt: vault.encrypt, decrypt: () => { throw new Error('keychain locked') } })
    expect(await broken.get('c', 't')).toBeNull()
    expect((await broken.list('c'))[0].mask).toBeNull()
  })
})
