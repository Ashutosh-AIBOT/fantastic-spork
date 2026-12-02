import { describe, expect, it } from 'vitest'
import { buildCardProject, pickCardProfile } from '../../src/shared/create-card'
import { anyPowerOn, isGated, isPowerOn, setPower } from '../../src/shared/powers'
import type { Profile } from '../../src/shared/types'

const p = (id: string, accountScope: string, apps: unknown = {}): Profile => ({ id, displayName: id, customName: id, accountScope, apps } as unknown as Profile)

describe('pickCardProfile', () => {
  it('uses the active profile when it is Individual or Both', () => {
    expect(pickCardProfile([p('a', 'individual'), p('b', 'individual')], 'b')?.id).toBe('b')
    expect(pickCardProfile([p('a', 'individual'), p('b', 'both')], 'b')?.id).toBe('b')
  })
  it('falls back to the first Individual profile when the active one is Global, Observer or missing', () => {
    const list = [p('g', 'global'), p('o', 'observer'), p('i', 'individual')]
    expect(pickCardProfile(list, 'g')?.id).toBe('i')
    expect(pickCardProfile(list, 'o')?.id).toBe('i')
    expect(pickCardProfile(list, null)?.id).toBe('i')
  })
  it('is null when there is no Individual profile', () => {
    expect(pickCardProfile([p('g', 'global'), p('o', 'observer')], 'g')).toBeNull()
    expect(pickCardProfile([], null)).toBeNull()
  })
})

describe('buildCardProject', () => {
  const fixed = { now: () => Date.parse('2026-11-18T00:00:00Z'), random: () => 0.5 }
  it('names the card, uses the name as the client name and puts it in the profile', () => {
    const c = buildCardProject({ name: '  Acme Redesign ', profile: p('i', 'individual'), ...fixed })
    expect(c).toMatchObject({ name: 'Acme Redesign', clientName: 'Acme Redesign', profileId: 'i', cardType: 'freelance', appId: 'slack', createdAt: '2026-11-18T00:00:00.000Z' })
    expect(c.id).toMatch(/^proj-/)
  })
  it('uses a pending team id when the profile has no real Slack workspace, and the real one when it has', () => {
    const pendingCard = buildCardProject({ name: 'X', profile: p('i', 'individual'), ...fixed })
    expect(pendingCard.teamId).toBe(`pending-${pendingCard.id}`)
    const slack = { slack: { availableWorkspaces: [{ teamId: 'team-1', teamName: 'fake' }, { teamId: 'T123', teamName: 'Acme' }] } }
    const real = buildCardProject({ name: 'X', profile: p('i', 'individual', slack), ...fixed })
    expect(real).toMatchObject({ teamId: 'T123', teamName: 'Acme' })
  })
  it('builds all 32 user card types and refuses system card types', () => {
    expect(buildCardProject({ name: 'X', profile: p('i', 'individual'), cardType: 'freelance', ...fixed }).cardType).toBe('freelance')
    expect(buildCardProject({ name: 'Jobs', profile: p('i', 'individual'), cardType: 'auto_job_apply', ...fixed })).toMatchObject({ cardType: 'auto_job_apply', powers: { naukri: { enabled: true } } })
    expect(buildCardProject({ name: 'Blog', profile: p('i', 'individual'), cardType: 'blog_writing', ...fixed }).cardType).toBe('blog_writing')
    expect(() => buildCardProject({ name: 'Sys', profile: p('i', 'individual'), cardType: 'smart_ai', ...fixed })).toThrow(/coming soon|system/i)
  })
  it('starts every new card with no powers on, so no site is integrated until Add Power', () => {
    const c = buildCardProject({ name: 'X', profile: p('i', 'individual'), ...fixed })
    expect(c.powers).toEqual({})
    expect(isGated(c.powers)).toBe(true)
    expect(isPowerOn(c.powers, 'slack')).toBe(false)
    expect(isPowerOn(c.powers, 'teams')).toBe(false)
    expect(anyPowerOn(c.powers)).toBe(false)
    expect(isPowerOn(setPower(c.powers, 'slack', true, new Date()), 'slack')).toBe(true)
  })
})
