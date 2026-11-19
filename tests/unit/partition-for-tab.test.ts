// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ names: [] as string[], withCookie: new Set<string>() }))
vi.mock('node:fs/promises', () => ({ readdir: async () => h.names }))
vi.mock('electron', () => ({
  BrowserWindow: class {},
  session: { fromPartition: (p: string) => ({ cookies: { get: async (f: { name: string }) => (h.withCookie.has(`${p}|${f.name}`) ? [{ name: f.name }] : []) } }) }
}))
vi.mock('../../src/main/profiles/session-partition', () => ({ CHROME_USER_AGENT: 'ua' }))

import { partitionForTab } from '../../src/main/website-scrapers/browser-http'

beforeEach(() => { h.names = []; h.withCookie.clear() })

describe('the signed-in session the app reads a website with', () => {
  it('prefers the card web session that holds the site login (old and company-scoped names)', async () => {
    h.names = ['profile-p1-link-naukri', 'card-a-web', 'card-b-web', 'co.acme.card.c9.tab.web']
    h.withCookie.add('persist:co.acme.card.c9.tab.web|nauk_at')
    expect(await partitionForTab('/ud', 'naukri', 'persist:anon')).toBe('persist:co.acme.card.c9.tab.web')
    h.withCookie.clear(); h.withCookie.add('persist:card-b-web|nauk_at')
    expect(await partitionForTab('/ud', 'naukri', 'persist:anon')).toBe('persist:card-b-web')
  })
  it('falls back to an older per-tab session, then to the plain one', async () => {
    h.names = ['card-a-web', 'profile-p1-link-naukri']
    expect(await partitionForTab('/ud', 'naukri', 'persist:anon')).toBe('persist:profile-p1-link-naukri')
    h.names = ['card-a-web']; expect(await partitionForTab('/ud', 'naukri', 'persist:anon')).toBe('persist:anon')
  })
})
