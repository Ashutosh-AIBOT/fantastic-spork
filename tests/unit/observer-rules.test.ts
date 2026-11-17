import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ProfileStore } from '../../src/main/profiles/profile-store'

describe('working space Observer rules', () => {
  let dir: string
  let store: ProfileStore
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'observer-'))
    store = new ProfileStore({ filePath: join(dir, 'profiles.json') })
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('creates one Observer per working space, without email, and is idempotent', async () => {
    const a = await store.ensureObserver('co-a')
    const again = await store.ensureObserver('co-a')
    const b = await store.ensureObserver('co-b')
    expect(again.id).toBe(a.id)
    expect(b.id).not.toBe(a.id)
    expect(a.accountScope).toBe('observer')
    expect(a.displayName).toBe('Observer')
    const observers = (await store.list()).filter((p) => p.accountScope === 'observer')
    expect(observers).toHaveLength(2)
  })

  it('the Observer cannot be renamed, rescoped or deleted', async () => {
    const o = await store.ensureObserver('co-a')
    await expect(store.setCustomName(o.id, 'Boss')).rejects.toThrow(/read-only/)
    await expect(store.setAccountScope(o.id, 'global')).rejects.toThrow(/read-only/)
    await expect(store.delete(o.id)).rejects.toThrow(/read-only/)
  })

  it('a second profile cannot become an Observer in the same working space', async () => {
    await store.ensureObserver('co-a')
    const p = await store.create('me@x.com', 'co-a')
    await expect(store.setAccountScope(p.id, 'observer')).rejects.toThrow(/exactly one/)
  })

  it('a profile without a working space cannot become an Observer', async () => {
    const p = await store.create('me@x.com')
    await expect(store.setAccountScope(p.id, 'observer')).rejects.toThrow(/inside a working space/)
  })

  it('normal profiles still change as before', async () => {
    const p = await store.create('me@x.com', 'co-a')
    expect((await store.setAccountScope(p.id, 'both')).accountScope).toBe('both')
    expect((await store.setCustomName(p.id, 'Me')).customName).toBe('Me')
  })
})
