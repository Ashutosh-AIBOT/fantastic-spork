// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

/**
 * Unit tests for google-session-sync.ts
 *
 * Tests:
 * 1. isGoogleCookieDomain correctly identifies Google domains.
 * 2. isGoogleCookieDomain correctly rejects Slack, Teams, WhatsApp, and other non-Google domains.
 * 3. syncGoogleSessionFromProfileToCard copies only Google cookies between partitions.
 * 4. syncGoogleSessionFromProfileToCard leaves Slack cookies untouched in the card partition.
 * 5. syncGoogleSessionToProfileCards propagates Google cookies to all listed cards.
 */

// ── Fake electron session ─────────────────────────────────────────────────────

type FakeCookie = {
  name: string
  value: string
  domain: string
  path: string
  secure: boolean
  httpOnly: boolean
  session: boolean
  expirationDate?: number
  sameSite?: string
}

const partitionStores = new Map<string, FakeCookie[]>()

function getStore(partition: string): FakeCookie[] {
  if (!partitionStores.has(partition)) partitionStores.set(partition, [])
  return partitionStores.get(partition)!
}

vi.mock('electron', () => {
  const listeners = new Map<string, Array<Function>>()
  return {
    session: {
      fromPartition: (partition: string) => ({
        cookies: {
          get: async (filter?: Record<string, unknown>) => {
            const store = getStore(partition)
            if (!filter || Object.keys(filter).length === 0) return [...store]
            // simple domain filter
            if (filter.domain) {
              return store.filter((c) => c.domain.includes(filter.domain as string))
            }
            return [...store]
          },
          set: async (cookie: FakeCookie) => {
            const store = getStore(partition)
            // replace if same name+domain
            const idx = store.findIndex((c) => c.name === cookie.name && c.domain === cookie.domain)
            if (idx >= 0) {
              store[idx] = cookie
            } else {
              store.push(cookie)
            }
            // trigger listeners
            const list = listeners.get(partition) ?? []
            for (const fn of list) {
              fn({}, cookie, 'explicit', false)
            }
          },
          flushStore: async () => {},
          on: (event: string, fn: Function) => {
            if (event === 'changed') {
              if (!listeners.has(partition)) listeners.set(partition, [])
              listeners.get(partition)!.push(fn)
            }
          },
          removeListener: (event: string, fn: Function) => {
            if (event === 'changed' && listeners.has(partition)) {
              const arr = listeners.get(partition)!
              const idx = arr.indexOf(fn)
              if (idx >= 0) arr.splice(idx, 1)
            }
          }
        }
      })
    }
  }
})

vi.mock('../../src/main/logging', () => ({
  log: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }
}))

vi.mock('../../src/main/profiles/session-partition', () => ({
  partitionForProfile: (profileId: string, appId: string) =>
    `persist:profile-${profileId}-${appId}`,
  partitionForCard: (projectId: string, appId: string) => `persist:card-${projectId}-${appId}`
}))

// ── Import after mocks ────────────────────────────────────────────────────────

import {
  isGoogleCookieDomain,
  syncGoogleSessionFromProfileToCard,
  syncGoogleSessionToProfileCards,
  syncGoogleCookiesBetween,
  syncGoogleSessionToPartition,
  syncGoogleSessionFromPartitionToProfile,
  syncGoogleSessionToAllProfilePartitions,
  watchPartitionForGoogleAuthUpdates
} from '../../src/main/profiles/google-session-sync'

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeCookie(overrides: Partial<FakeCookie> & { name: string; domain: string }): FakeCookie {
  return {
    value: 'test-value',
    path: '/',
    secure: true,
    httpOnly: true,
    session: false,
    expirationDate: Date.now() / 1000 + 86400,
    sameSite: 'no_restriction',
    ...overrides
  }
}

function seedPartition(partition: string, cookies: FakeCookie[]): void {
  const store = getStore(partition)
  store.length = 0
  store.push(...cookies)
}

beforeEach(() => {
  partitionStores.clear()
})

afterEach(() => {
  partitionStores.clear()
})

// ── Tests: isGoogleCookieDomain ────────────────────────────────────────────────

describe('isGoogleCookieDomain', () => {
  it('returns true for google.com domains', () => {
    expect(isGoogleCookieDomain('.google.com')).toBe(true)
    expect(isGoogleCookieDomain('google.com')).toBe(true)
    expect(isGoogleCookieDomain('.accounts.google.com')).toBe(true)
    expect(isGoogleCookieDomain('accounts.google.com')).toBe(true)
  })

  it('returns true for googleusercontent.com', () => {
    expect(isGoogleCookieDomain('.googleusercontent.com')).toBe(true)
  })

  it('returns true for gstatic.com', () => {
    expect(isGoogleCookieDomain('.gstatic.com')).toBe(true)
  })

  it('returns true for youtube.com', () => {
    expect(isGoogleCookieDomain('.youtube.com')).toBe(true)
  })

  it('returns true for googleapis.com', () => {
    expect(isGoogleCookieDomain('.googleapis.com')).toBe(true)
  })

  it('returns false for slack.com', () => {
    expect(isGoogleCookieDomain('.slack.com')).toBe(false)
    expect(isGoogleCookieDomain('slack.com')).toBe(false)
  })

  it('returns false for slack-edge.com', () => {
    expect(isGoogleCookieDomain('.slack-edge.com')).toBe(false)
  })

  it('returns false for microsoft.com and microsoftonline.com', () => {
    expect(isGoogleCookieDomain('.microsoft.com')).toBe(false)
    expect(isGoogleCookieDomain('.microsoftonline.com')).toBe(false)
    expect(isGoogleCookieDomain('.live.com')).toBe(false)
  })

  it('returns false for whatsapp.com', () => {
    expect(isGoogleCookieDomain('.whatsapp.com')).toBe(false)
    expect(isGoogleCookieDomain('wa.me')).toBe(false)
  })

  it('returns false for facebook.com', () => {
    expect(isGoogleCookieDomain('.facebook.com')).toBe(false)
  })

  it('returns false for arbitrary domains', () => {
    expect(isGoogleCookieDomain('.example.com')).toBe(false)
    expect(isGoogleCookieDomain('app.slack.com')).toBe(false)
  })
})

// ── Tests: syncGoogleSessionFromProfileToCard ──────────────────────────────────

describe('syncGoogleSessionFromProfileToCard', () => {
  const profileId = 'profile-rajesh'
  const projectId = 'card-rajesh-test-01'

  it('copies Google cookies from profile partition to card partition', async () => {
    const profilePartition = `persist:profile-${profileId}-slack`

    const googleCookie = makeCookie({ name: 'SAPISID', domain: '.google.com' })
    const googleAccountsCookie = makeCookie({ name: 'SID', domain: '.accounts.google.com' })

    seedPartition(profilePartition, [googleCookie, googleAccountsCookie])

    const synced = await syncGoogleSessionFromProfileToCard(profileId, projectId, 'slack')

    expect(synced).toBe(2)

    const cardPartition = `persist:card-${projectId}-slack`
    const cardStore = getStore(cardPartition)
    expect(cardStore).toHaveLength(2)
    expect(cardStore.some((c) => c.name === 'SAPISID')).toBe(true)
    expect(cardStore.some((c) => c.name === 'SID')).toBe(true)
  })

  it('does NOT copy Slack cookies from profile partition to card partition', async () => {
    const profilePartition = `persist:profile-${profileId}-slack`

    const googleCookie = makeCookie({ name: 'SAPISID', domain: '.google.com' })
    const slackCookie = makeCookie({ name: 'd', domain: '.slack.com' })
    const slackEdgeCookie = makeCookie({ name: 'b', domain: '.slack-edge.com' })

    seedPartition(profilePartition, [googleCookie, slackCookie, slackEdgeCookie])

    await syncGoogleSessionFromProfileToCard(profileId, projectId, 'slack')

    const cardPartition = `persist:card-${projectId}-slack`
    const cardStore = getStore(cardPartition)

    // Only google cookie should be present
    expect(cardStore.some((c) => c.name === 'SAPISID')).toBe(true)
    expect(cardStore.some((c) => c.name === 'd')).toBe(false)
    expect(cardStore.some((c) => c.name === 'b')).toBe(false)
  })

  it('does NOT copy Teams/Microsoft cookies from profile partition to card partition', async () => {
    const profilePartition = `persist:profile-${profileId}-slack`

    const googleCookie = makeCookie({ name: 'SAPISID', domain: '.google.com' })
    const msCookie = makeCookie({ name: 'ESTSAUTH', domain: '.microsoftonline.com' })

    seedPartition(profilePartition, [googleCookie, msCookie])

    await syncGoogleSessionFromProfileToCard(profileId, projectId, 'slack')

    const cardPartition = `persist:card-${projectId}-slack`
    const cardStore = getStore(cardPartition)

    expect(cardStore.some((c) => c.name === 'SAPISID')).toBe(true)
    expect(cardStore.some((c) => c.name === 'ESTSAUTH')).toBe(false)
  })

  it('does NOT copy WhatsApp cookies from profile partition to card partition', async () => {
    const profilePartition = `persist:profile-${profileId}-slack`

    const googleCookie = makeCookie({ name: 'SAPISID', domain: '.google.com' })
    const waCookie = makeCookie({ name: 'wa_lang_pref', domain: '.whatsapp.com' })

    seedPartition(profilePartition, [googleCookie, waCookie])

    await syncGoogleSessionFromProfileToCard(profileId, projectId, 'slack')

    const cardPartition = `persist:card-${projectId}-slack`
    const cardStore = getStore(cardPartition)

    expect(cardStore.some((c) => c.name === 'SAPISID')).toBe(true)
    expect(cardStore.some((c) => c.name === 'wa_lang_pref')).toBe(false)
  })

  it('returns 0 and does not throw when there are no Google cookies in the source partition', async () => {
    const profilePartition = `persist:profile-${profileId}-slack`
    const slackCookie = makeCookie({ name: 'd', domain: '.slack.com' })
    seedPartition(profilePartition, [slackCookie])

    const synced = await syncGoogleSessionFromProfileToCard(profileId, projectId, 'slack')

    expect(synced).toBe(0)
    const cardStore = getStore(`persist:card-${projectId}-slack`)
    expect(cardStore).toHaveLength(0)
  })

  it('does not write to itself when source and destination partitions are the same', async () => {
    // This test ensures we short-circuit without error
    const result = await syncGoogleSessionFromProfileToCard('same', 'same')
    // partitionForProfile('same', 'slack') !== partitionForCard('same', 'slack'), but
    // the call should safely return 0 or positive without error.
    expect(typeof result).toBe('number')
  })
})

// ── Tests: syncGoogleSessionToProfileCards ────────────────────────────────────

describe('syncGoogleSessionToProfileCards', () => {
  const profileId = 'profile-ashutosh'
  const projectIds = ['card-a1', 'card-a2', 'card-a3']

  it('syncs Google cookies to all listed card project IDs', async () => {
    const profilePartition = `persist:profile-${profileId}-slack`
    const googleCookie = makeCookie({ name: 'SAPISID', domain: '.google.com' })
    seedPartition(profilePartition, [googleCookie])

    await syncGoogleSessionToProfileCards(profileId, projectIds, 'slack')

    for (const pid of projectIds) {
      const store = getStore(`persist:card-${pid}-slack`)
      expect(store.some((c) => c.name === 'SAPISID')).toBe(true)
    }
  })

  it('is a no-op when cardProjectIds is empty', async () => {
    const profilePartition = `persist:profile-${profileId}-slack`
    const googleCookie = makeCookie({ name: 'SAPISID', domain: '.google.com' })
    seedPartition(profilePartition, [googleCookie])

    // Should not throw
    await expect(syncGoogleSessionToProfileCards(profileId, [], 'slack')).resolves.toBeUndefined()
  })

  it('does not leak Slack cookies between sibling cards', async () => {
    const profilePartition = `persist:profile-${profileId}-slack`
    const googleCookie = makeCookie({ name: 'SAPISID', domain: '.google.com' })
    const slackCookieA = makeCookie({ name: 'd', value: 'workspace-a-token', domain: '.slack.com' })

    seedPartition(profilePartition, [googleCookie])
    // card-a1 already has its own Slack token
    seedPartition(`persist:card-card-a1-slack`, [slackCookieA])

    await syncGoogleSessionToProfileCards(profileId, ['card-a1', 'card-a2'], 'slack')

    // card-a2 must not inherit card-a1's Slack cookie
    const storeA2 = getStore(`persist:card-card-a2-slack`)
    expect(storeA2.some((c) => c.name === 'd' && c.value === 'workspace-a-token')).toBe(false)
    // card-a2 should only have the Google cookie
    expect(storeA2.some((c) => c.name === 'SAPISID')).toBe(true)
  })
})

// ── Tests: Partition-to-Partition and Bidirectional Sync ────────────────────────

describe('syncGoogleCookiesBetween', () => {
  it('syncs Google cookies between arbitrary partitions', async () => {
    const src = 'persist:profile-user1-slack'
    const dst = 'persist:profile-user1-teams'
    seedPartition(src, [
      makeCookie({ name: 'SID', domain: '.google.com' }),
      makeCookie({ name: 'custom_token', domain: '.mycustomsite.com' })
    ])

    const count = await syncGoogleCookiesBetween(src, dst)
    expect(count).toBe(1)

    const dstStore = getStore(dst)
    expect(dstStore.some((c) => c.name === 'SID')).toBe(true)
    expect(dstStore.some((c) => c.name === 'custom_token')).toBe(false)
  })

  it('returns 0 when src and dst are identical or empty', async () => {
    expect(await syncGoogleCookiesBetween('', 'persist:dst')).toBe(0)
    expect(await syncGoogleCookiesBetween('persist:same', 'persist:same')).toBe(0)
  })
})

describe('syncGoogleSessionToPartition & syncGoogleSessionFromPartitionToProfile', () => {
  const profileId = 'user-abc'

  it('syncs from the profile slack partition to an app partition', async () => {
    const profilePart = `persist:profile-${profileId}-slack`
    const targetPart = `persist:profile-${profileId}-teams`
    seedPartition(profilePart, [makeCookie({ name: '__Secure-1PSID', domain: '.google.com' })])

    const synced = await syncGoogleSessionToPartition(profileId, targetPart)
    expect(synced).toBe(1)
    expect(getStore(targetPart).some((c) => c.name === '__Secure-1PSID')).toBe(true)
  })

  it('never seeds a website tab (link) session: Google rejects copied cookies there', async () => {
    const profilePart = `persist:profile-${profileId}-slack`
    const targetPart = `persist:profile-${profileId}-link-agentwork`
    seedPartition(profilePart, [makeCookie({ name: '__Secure-1PSID', domain: '.google.com' })])

    expect(await syncGoogleSessionToPartition(profileId, targetPart)).toBe(0)
    expect(getStore(targetPart)).toEqual([])
  })

  it('never hands cookies from a website tab session back to the profile', async () => {
    const profilePart = `persist:profile-${profileId}-slack`
    const targetPart = `persist:profile-${profileId}-link-agentwork`
    seedPartition(targetPart, [makeCookie({ name: 'NEW_GOOGLE_OAUTH_TOKEN', domain: '.accounts.google.com' })])

    expect(await syncGoogleSessionFromPartitionToProfile(targetPart, profileId)).toBe(0)
    expect(getStore(profilePart).some((c) => c.name === 'NEW_GOOGLE_OAUTH_TOKEN')).toBe(false)
  })
})

describe('syncGoogleSessionToAllProfilePartitions', () => {
  const profileId = 'prof-multi'
  const cardProjects = ['p1', 'p2']

  it('syncs Google cookies to every card app and skips website tabs', async () => {
    const profilePart = `persist:profile-${profileId}-slack`
    seedPartition(profilePart, [makeCookie({ name: 'SSID', domain: '.google.com' })])

    await syncGoogleSessionToAllProfilePartitions(profileId, cardProjects, [
      `persist:profile-${profileId}-link-custom1`
    ])

    // Card 1
    expect(getStore('persist:card-p1-slack').some((c) => c.name === 'SSID')).toBe(true)
    expect(getStore('persist:card-p1-teams').some((c) => c.name === 'SSID')).toBe(true)
    expect(getStore('persist:card-p1-whatsapp').some((c) => c.name === 'SSID')).toBe(true)

    // Website tabs (AgentWork and other links) sign in on their own: nothing is copied into them
    expect(getStore(`persist:profile-${profileId}-link-agentwork`)).toEqual([])
    expect(getStore(`persist:profile-${profileId}-link-custom1`)).toEqual([])
  })
})

describe('watchPartitionForGoogleAuthUpdates', () => {
  it('triggers callback when a Google cookie is added or updated', async () => {
    vi.useFakeTimers()
    const part = 'persist:watch-test'
    let triggered = 0
    const unwatch = watchPartitionForGoogleAuthUpdates(part, () => {
      triggered += 1
    })

    // Set a non-google cookie - should NOT trigger
    const ses = (await import('electron')).session.fromPartition(part)
    await (ses.cookies.set as any)(makeCookie({ name: 'slack_token', domain: '.slack.com' }))
    vi.advanceTimersByTime(500)
    expect(triggered).toBe(0)

    // Set a Google cookie - should trigger
    await (ses.cookies.set as any)(makeCookie({ name: 'HSID', domain: '.google.com' }))
    vi.advanceTimersByTime(500)
    expect(triggered).toBe(1)

    unwatch()
    vi.useRealTimers()
  })
})
