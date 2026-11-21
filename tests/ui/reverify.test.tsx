// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import { reverifyProfile } from '../../src/renderer/src/lib/reverify'

describe('reverifyProfile (Profiles Hub: Sign in again)', () => {
  it('closes the hub, opens the profile, signs in again (reauth) and tells whether the profile ends signed in', async () => {
    const order: string[] = []
    const profile = { id: 'vp-pr-content-1', displayName: 'Content Profile 01', googleAuthStatus: 'not-signed-in' }
    useProfileStore.setState({
      profiles: [profile] as never,
      activateProfile: vi.fn(async () => { order.push('activate') }),
      startGoogleAuth: vi.fn(async (_id: string, _b: unknown, reauth?: boolean) => { order.push(`google:${reauth}`) }),
      loadProfiles: vi.fn(async () => { order.push('load'); useProfileStore.setState({ profiles: [{ ...profile, googleAuthStatus: 'signed-in' }] as never }) })
    } as never)
    const close = vi.fn(() => { order.push('close') })
    expect(await reverifyProfile('vp-pr-content-1', close)).toBe(true)
    expect(order).toEqual(['close', 'activate', 'google:true', 'load'])
  })
  it('a failed or cancelled try leaves the profile in place and answers false', async () => {
    const profile = { id: 'p', displayName: 'P', googleAuthStatus: 'not-signed-in' }
    useProfileStore.setState({ profiles: [profile] as never, activateProfile: vi.fn(async () => undefined), startGoogleAuth: vi.fn(async () => { throw new Error('cancelled') }), loadProfiles: vi.fn(async () => undefined) } as never)
    expect(await reverifyProfile('p', () => undefined)).toBe(false)
    expect(useProfileStore.getState().profiles).toHaveLength(1)
  })
})
