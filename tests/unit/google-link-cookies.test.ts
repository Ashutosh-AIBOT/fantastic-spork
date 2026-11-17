// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

type Cookie = { name: string; value: string; domain: string; path: string; secure: boolean }
const jars = new Map<string, Cookie[]>()
const jar = (p: string): Cookie[] => jars.get(p) ?? (jars.set(p, []), jars.get(p)!)

vi.mock('electron', () => ({
  session: {
    fromPartition: (p: string) => ({
      cookies: {
        get: async () => [...jar(p)],
        remove: async (url: string, name: string) => {
          const host = new URL(url).hostname
          const list = jar(p)
          const i = list.findIndex((c) => c.name === name && c.domain.replace(/^\./, '') === host)
          if (i >= 0) list.splice(i, 1)
        }
      }
    })
  }
}))
vi.mock('../../src/main/logging', () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() } }))
vi.mock('../../src/main/profiles/session-partition', () => ({
  partitionForProfile: (id: string, app: string) => `persist:profile-${id}-${app}`,
  partitionForCard: (id: string, app: string) => `persist:card-${id}-${app}`
}))

import { isLinkPartition, removeSeededGoogleCookies } from '../../src/main/profiles/google-link-cookies'

const c = (name: string, value: string, domain = '.google.com'): Cookie => ({ name, value, domain, path: '/', secure: true })
const PROFILE = 'persist:profile-u1-slack'
const LINK = 'persist:profile-u1-link-agentwork'

beforeEach(() => jars.clear())

describe('isLinkPartition', () => {
  it('is true only for website tab sessions', () => {
    expect(isLinkPartition(LINK)).toBe(true)
    expect(isLinkPartition('persist:card-p1-slack')).toBe(false)
    expect(isLinkPartition(PROFILE)).toBe(false)
  })
})

describe('removeSeededGoogleCookies', () => {
  it('removes only google cookies that are exact copies of the profile ones', async () => {
    jar(PROFILE).push(c('SID', 'same'), c('HSID', 'same2'))
    jar(LINK).push(c('SID', 'same'), c('HSID', 'DIFFERENT'), c('portal_session', 'keep', 'agents.excellencetechnologies.in'))
    expect(await removeSeededGoogleCookies('u1', LINK)).toBe(1)
    expect(jar(LINK).map((x) => x.name).sort()).toEqual(['HSID', 'portal_session'])
  })

  it('never touches the profile session or a non-link session', async () => {
    jar(PROFILE).push(c('SID', 'same'))
    jar('persist:card-p1-slack').push(c('SID', 'same'))
    expect(await removeSeededGoogleCookies('u1', 'persist:card-p1-slack')).toBe(0)
    expect(jar('persist:card-p1-slack')).toHaveLength(1)
    expect(jar(PROFILE)).toHaveLength(1)
  })

  it('does nothing without a profile id and is safe to run twice', async () => {
    jar(PROFILE).push(c('SID', 'same'))
    jar(LINK).push(c('SID', 'same'))
    expect(await removeSeededGoogleCookies('', LINK)).toBe(0)
    expect(await removeSeededGoogleCookies('u1', LINK)).toBe(1)
    expect(await removeSeededGoogleCookies('u1', LINK)).toBe(0)
  })
})
