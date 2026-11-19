// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type C = { name: string; value: string; domain: string; path: string; secure: boolean; httpOnly: boolean; session: boolean; expirationDate?: number; sameSite?: string }
const stores = new Map<string, C[]>()
const listeners = new Map<string, Array<(...a: unknown[]) => void>>()
let sets = 0
let accountsJson = '["gaia.l.a.r",[["gaia.l.a",1,"x","x@x"]]]'
const store = (p: string): C[] => { if (!stores.has(p)) stores.set(p, []); return stores.get(p)! }

vi.mock('electron', () => ({
  session: {
    fromPartition: (p: string) => ({
      fetch: async () => ({ text: async () => accountsJson }),
      cookies: {
        get: async () => [...store(p)],
        set: async (d: Record<string, unknown>) => {
          sets += 1
          const domain = (d.domain as string | undefined) ?? new URL(d.url as string).hostname
          const c = { ...(d as object), domain, session: !d.expirationDate } as C
          const s = store(p); const i = s.findIndex((x) => x.name === c.name && x.domain === c.domain && x.path === c.path)
          if (i >= 0) s[i] = c; else s.push(c)
          for (const fn of listeners.get(p) ?? []) fn({}, c, 'explicit', false)
        },
        flushStore: async () => undefined,
        on: (e: string, fn: (...a: unknown[]) => void) => { if (e === 'changed') listeners.set(p, [...(listeners.get(p) ?? []), fn]) },
        removeListener: (_e: string, fn: (...a: unknown[]) => void) => { listeners.set(p, (listeners.get(p) ?? []).filter((f) => f !== fn)) }
      }
    })
  }
}))
vi.mock('../../src/main/logging', () => ({ log: { info: vi.fn(), warn: vi.fn(), debug: vi.fn(), error: vi.fn() } }))

import { cardSessions, googleAccountsIn, googleSourceOf, partitionForCardWeb, profileSessions, seedCard, startCardSessionSync } from '../../src/main/profiles/card-web-sync'

const PROFILE = 'persist:profile-p1-slack'
const google = (name: string, value: string): C => ({ name, value, domain: '.google.com', path: '/', secure: true, httpOnly: true, session: false, expirationDate: 2_000_000_000, sameSite: 'no_restriction' })
const names = (p: string): string[] => store(p).map((c) => c.name).sort()

beforeEach(() => { stores.clear(); listeners.clear(); sets = 0; accountsJson = '["gaia.l.a.r",[["gaia.l.a",1,"x","x@x"]]]' })
afterEach(() => { vi.useRealTimers() })

describe('card sessions', () => {
  it('a card has one web session plus its Slack, Teams and WhatsApp sessions', () => {
    expect(partitionForCardWeb('c1')).toBe('persist:card-c1-web')
    expect(cardSessions('c1')).toEqual(['persist:card-c1-web', 'persist:card-c1-slack', 'persist:card-c1-teams', 'persist:card-c1-whatsapp'])
  })
})

describe('seeding a card from its profile', () => {
  it('copies only Google cookies into every session of the card, with their exact values', async () => {
    store(PROFILE).push(google('SID', 'a'), google('__Secure-1PSID', 'b'), { ...google('d_s_id', 'x'), domain: '.slack.com' })
    expect(await seedCard('p1', 'c1')).toBe(8)
    for (const p of cardSessions('c1')) expect(names(p)).toEqual(['SID', '__Secure-1PSID'])
    expect(store('persist:card-c1-web').find((c) => c.name === 'SID')).toMatchObject({ value: 'a', domain: '.google.com', secure: true, httpOnly: true, expirationDate: 2_000_000_000 })
  })
  it('does not depend on any suite power: a card with no powers is seeded the same', async () => {
    store(PROFILE).push(google('SID', 'a')); await seedCard('p1', 'plain-card'); expect(names('persist:card-plain-card-web')).toEqual(['SID'])
  })
  it('the second copy changes nothing (so copying both ways cannot loop)', async () => {
    store(PROFILE).push(google('SID', 'a')); await seedCard('p1', 'c1'); sets = 0
    expect(await seedCard('p1', 'c1')).toBe(0); expect(sets).toBe(0)
    store(PROFILE)[0] = google('SID', 'a2'); expect(await seedCard('p1', 'c1', false)).toBe(1)
  })
  it('only the web session when asked, and nothing without a profile', async () => {
    store(PROFILE).push(google('SID', 'a')); await seedCard('p1', 'c1', false); expect(names('persist:card-c1-web')).toEqual(['SID']); expect(names('persist:card-c1-slack')).toEqual([])
    expect(await seedCard('', 'c1')).toBe(0)
  })
})

describe('keeping cards in step', () => {
  const cards = [{ id: 'c1', profileId: 'p1' }, { id: 'c2', profileId: 'p1' }, { id: 'loose' }]
  it('seeds every card with a profile at start', async () => {
    vi.useFakeTimers(); store(PROFILE).push(google('SID', 'a'))
    const stop = startCardSessionSync(async () => cards); await vi.advanceTimersByTimeAsync(10)
    expect(names('persist:card-c1-web')).toEqual(['SID']); expect(names('persist:card-c2-slack')).toEqual(['SID']); expect(names('persist:card-loose-web')).toEqual([]); stop()
  })
  it('a profile login or refresh reaches all its cards; a login inside a card tab reaches the profile; no endless copying', async () => {
    vi.useFakeTimers(); store(PROFILE).push(google('SID', 'a'))
    const stop = startCardSessionSync(async () => cards); await vi.advanceTimersByTimeAsync(10)
    await (await import('electron')).session.fromPartition(PROFILE).cookies.set({ url: 'https://accounts.google.com/', name: 'SID', value: 'a-new', domain: '.google.com', path: '/', secure: true, expirationDate: 2_000_000_000 })
    await vi.advanceTimersByTimeAsync(2000)
    expect(store('persist:card-c1-web').find((c) => c.name === 'SID')?.value).toBe('a-new'); expect(store('persist:card-c2-web').find((c) => c.name === 'SID')?.value).toBe('a-new')
    await (await import('electron')).session.fromPartition('persist:card-c1-web').cookies.set({ url: 'https://accounts.google.com/', name: 'SID', value: 'from-tab', domain: '.google.com', path: '/', secure: true, expirationDate: 2_000_000_000 })
    await vi.advanceTimersByTimeAsync(2000)
    expect(store(PROFILE).find((c) => c.name === 'SID')?.value).toBe('from-tab')
    const settled = sets; await vi.advanceTimersByTimeAsync(5000); expect(sets).toBe(settled)
    stop()
  })
  it('picks up a card created later', async () => {
    vi.useFakeTimers(); store(PROFILE).push(google('SID', 'a')); const list = [{ id: 'c1', profileId: 'p1' }]
    const stop = startCardSessionSync(async () => list, 1000); await vi.advanceTimersByTimeAsync(10)
    list.push({ id: 'new1', profileId: 'p1' }); await vi.advanceTimersByTimeAsync(1500)
    expect(names('persist:card-new1-web')).toEqual(['SID']); stop()
  })
})

describe('asking Google if the session is signed in', () => {
  it('counts the accounts only', async () => { expect(await googleAccountsIn('persist:card-c1-web')).toBe(1); accountsJson = '["gaia.l.a.r",[]]'; expect(await googleAccountsIn('persist:card-c1-web')).toBe(0) })
  it('null when Google cannot be asked', async () => { accountsJson = '<html>'; expect(await googleAccountsIn('persist:card-c1-web')).toBeNull() })
})

describe('where the profile keeps its Google login', () => {
  it('looks at Slack, then Teams, then WhatsApp, and uses the first that has Google cookies', async () => {
    expect(profileSessions('p1')).toEqual(['persist:profile-p1-slack', 'persist:profile-p1-teams', 'persist:profile-p1-whatsapp'])
    expect(await googleSourceOf('p1')).toBe('persist:profile-p1-slack')
    store('persist:profile-p1-whatsapp').push(google('SID', 'w')); expect(await googleSourceOf('p1')).toBe('persist:profile-p1-whatsapp')
    store('persist:profile-p1-teams').push(google('SID', 't')); expect(await googleSourceOf('p1')).toBe('persist:profile-p1-teams')
  })
  it('a card is seeded from that session', async () => {
    store('persist:profile-p1-teams').push(google('SID', 'from-teams'))
    await seedCard('p1', 'c1'); for (const p of cardSessions('c1')) expect(store(p).find((c) => c.name === 'SID')?.value).toBe('from-teams')
  })
  it('a login made in a card tab goes back to the session that holds the profile login', async () => {
    vi.useFakeTimers(); store('persist:profile-p1-teams').push(google('SID', 't'))
    const stop = startCardSessionSync(async () => [{ id: 'c1', profileId: 'p1' }]); await vi.advanceTimersByTimeAsync(10)
    await (await import('electron')).session.fromPartition('persist:card-c1-web').cookies.set({ url: 'https://accounts.google.com/', name: 'SID', value: 'tab-login', domain: '.google.com', path: '/', secure: true, expirationDate: 2_000_000_000 })
    await vi.advanceTimersByTimeAsync(2000); expect(store('persist:profile-p1-teams').find((c) => c.name === 'SID')?.value).toBe('tab-login'); stop()
  })
})
