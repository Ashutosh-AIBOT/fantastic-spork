import { describe, expect, it } from 'vitest'
import { platformCaps } from '../../src/shared/suites'

// Values the old per-platform branches produced (useProfiles, browser-view-manager, profile-store).
const OLD: Record<string, { hasWorkspaces: boolean; embedLogin: boolean; workspaceApi: boolean; homeUrl: string; background: string }> = {
  slack: { hasWorkspaces: true, embedLogin: false, workspaceApi: true, homeUrl: 'https://app.slack.com/client', background: '#0C0D11' },
  teams: { hasWorkspaces: true, embedLogin: true, workspaceApi: false, homeUrl: 'https://teams.microsoft.com/v2/', background: '#0C0D11' },
  whatsapp: { hasWorkspaces: false, embedLogin: true, workspaceApi: false, homeUrl: 'https://web.whatsapp.com/', background: '#111B21' }
}

describe('platformCaps', () => {
  for (const [id, want] of Object.entries(OLD)) {
    it(`${id} matches the old branches`, () => {
      const c = platformCaps(id)
      expect(c.known).toBe(true)
      expect({ hasWorkspaces: c.hasWorkspaces, embedLogin: c.embedLogin, workspaceApi: c.workspaceApi, homeUrl: c.homeUrl, background: c.background }).toEqual(want)
    })
  }
  it('login kinds', () => {
    expect(platformCaps('slack').loginKind).toBe('google-sso')
    expect(platformCaps('teams').loginKind).toBe('microsoft')
    expect(platformCaps('whatsapp').loginKind).toBe('qr')
  })
  it('unknown platform gets the old fallbacks', () => {
    const c = platformCaps('discord')
    expect(c).toEqual({ known: false, hasWorkspaces: false, workspaceApi: false, loginKind: undefined, embedLogin: false, homeUrl: 'https://app.slack.com/client', background: '#0C0D11' })
  })
  it('embedLogin and the no-workspace skip semantics', () => {
    const skip = (id: string) => { const c = platformCaps(id); return c.known && !c.hasWorkspaces }
    expect(['slack', 'teams', 'whatsapp', 'discord'].map((id) => platformCaps(id).embedLogin)).toEqual([false, true, true, false])
    expect(['slack', 'teams', 'whatsapp', 'discord'].map(skip)).toEqual([false, false, true, false])
  })
})
