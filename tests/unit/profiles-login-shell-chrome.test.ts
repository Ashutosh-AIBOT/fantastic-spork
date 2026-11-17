import { describe, expect, it, vi } from 'vitest'

/**
 * Characterization of the per-app login started through IpcChannels.ProfileStartAppLogin (and the card
 * login). Pins the exact ordered sequence of store writes, renderer notifications, embed calls and Chrome
 * calls, the return value and the error messages. Teams and WhatsApp run their real flow against a fake
 * WebContents; Chrome is mocked. Written against the code before the login shell refactor (Round 6).
 */
vi.mock('electron', async (importOriginal) => (await import('./profiles-login-shell/mocks')).electron(await importOriginal()))
vi.mock('../../src/main/logging', async () => (await import('./profiles-login-shell/mocks')).logging)
vi.mock('../../src/main/ipc/handle', async () => (await import('./profiles-login-shell/mocks')).handle)
vi.mock('../../src/main/profiles/chrome-browser-auth', async () => (await import('./profiles-login-shell/mocks')).chromeAuth)
vi.mock('../../src/main/profiles/google-session-sync', async () => (await import('./profiles-login-shell/mocks')).googleSync)

import { B, calls, chrome, makeProfile, setup, startCard, summary, useLoginHarness } from './profiles-login-shell/harness'

useLoginHarness()

describe('Slack login (Chrome)', () => {
  it('success: busy status, Chrome, google mark, embed, theme, signed-in', async () => {
    chrome.slack.mockResolvedValue('signed-in')
    const start = setup({ profile: makeProfile({ slack: 'signing-in-slack' }) })
    const out = await start('slack')
    expect(summary(out)).toEqual({ google: 'signed-in', slack: 'signed-in', teams: 'not-signed-in', whatsapp: 'not-signed-in' })
    expect(calls).toEqual([
      'notify.progress(Waiting for Slack sign-in…)',
      'store.get(p1)',
      'store.get(p1)',
      'store.forceSession(slack,not-signed-in)',
      'store.setSession(slack,signing-in-slack)',
      'notify.status(slack=signing-in-slack)',
      'notify.profile(google=signed-in,slack=signing-in-slack,teams=not-signed-in,whatsapp=not-signed-in)',
      `chrome.slack(p1,hint=me@x.com,bounds=${B},parent=win)`,
      'store.setGoogle(signed-in)',
      'chrome.closeStayEmbed',
      'view.isCardEmbedActive',
      'view.setEmbedVisible(true)',
      `view.activate(p1,slack,${B})`,
      'view.sampleSlackTheme',
      'store.forceSession(slack,signed-in)',
      'notify.status(slack=signed-in)',
      'notify.profile(google=signed-in,slack=signed-in,teams=not-signed-in,whatsapp=not-signed-in)'
    ])
  })

  it('success with a card embed active and default bounds: no embed attach', async () => {
    chrome.slack.mockResolvedValue('signed-in')
    const start = setup({ cardEmbedActive: true })
    await start('slack', true)
    expect(calls.slice(6)).toEqual([
      'chrome.slack(p1,hint=me@x.com,bounds=undefined,parent=win)',
      'store.setGoogle(signed-in)',
      'chrome.closeStayEmbed',
      'view.isCardEmbedActive',
      'view.sampleSlackTheme',
      'store.forceSession(slack,signed-in)',
      'notify.status(slack=signed-in)',
      'notify.profile(google=signed-in,slack=signed-in,teams=not-signed-in,whatsapp=not-signed-in)'
    ])
  })

  it('failed auth: not-signed-in and notify, no embed', async () => {
    chrome.slack.mockResolvedValue('cancelled')
    const start = setup()
    const out = await start('slack')
    expect(summary(out).slack).toBe('not-signed-in')
    expect(calls).toEqual([
      'notify.progress(Waiting for Slack sign-in…)',
      'store.get(p1)',
      'store.get(p1)',
      'store.setSession(slack,signing-in-slack)',
      'notify.status(slack=signing-in-slack)',
      'notify.profile(google=signed-in,slack=signing-in-slack,teams=not-signed-in,whatsapp=not-signed-in)',
      `chrome.slack(p1,hint=me@x.com,bounds=${B},parent=win)`,
      'store.forceSession(slack,not-signed-in)',
      'notify.status(slack=not-signed-in)',
      'notify.profile(google=signed-in,slack=not-signed-in,teams=not-signed-in,whatsapp=not-signed-in)'
    ])
  })

  it('Google first when Google is not signed in; Google failure stops before Slack', async () => {
    chrome.google.mockResolvedValue('cancelled')
    const start = setup({ profile: makeProfile({}, 'not-signed-in') })
    const out = await start('slack')
    expect(summary(out).google).toBe('not-signed-in')
    expect(calls).toEqual([
      'notify.progress(Waiting for Slack sign-in…)',
      'store.get(p1)',
      'store.get(p1)',
      'store.forceGoogle(signing-in)',
      'store.get(p1)',
      'notify.profile(google=signing-in,slack=not-signed-in,teams=not-signed-in,whatsapp=not-signed-in)',
      'notify.progress(Opening Chrome…)',
      'chrome.google(p1,hint=me@x.com)',
      'notify.progress(Cancelled.)',
      'store.forceGoogle(not-signed-in)',
      'notify.profile(google=not-signed-in,slack=not-signed-in,teams=not-signed-in,whatsapp=not-signed-in)'
    ])
  })

  it('Google first then Slack when Google succeeds', async () => {
    chrome.google.mockResolvedValue('signed-in')
    chrome.slack.mockResolvedValue('signed-in')
    const start = setup({ profile: makeProfile({}, 'not-signed-in') })
    const out = await start('slack')
    expect(summary(out)).toEqual({ google: 'signed-in', slack: 'signed-in', teams: 'not-signed-in', whatsapp: 'not-signed-in' })
    expect(calls.slice(0, 16)).toEqual([
      'notify.progress(Waiting for Slack sign-in…)',
      'store.get(p1)',
      'store.get(p1)',
      'store.forceGoogle(signing-in)',
      'store.get(p1)',
      'notify.profile(google=signing-in,slack=not-signed-in,teams=not-signed-in,whatsapp=not-signed-in)',
      'notify.progress(Opening Chrome…)',
      'chrome.google(p1,hint=me@x.com)',
      'notify.progress(Google signed in.)',
      'store.forceGoogle(signed-in)',
      'notify.profile(google=signed-in,slack=not-signed-in,teams=not-signed-in,whatsapp=not-signed-in)',
      'syncGoogle(p1)',
      'store.get(p1)',
      'store.setSession(slack,signing-in-slack)',
      'notify.status(slack=signing-in-slack)',
      'notify.profile(google=signed-in,slack=signing-in-slack,teams=not-signed-in,whatsapp=not-signed-in)'
    ])
  })

  it('in-flight re-entry returns the current profile without starting again', async () => {
    let release!: (v: string) => void
    chrome.slack.mockReturnValue(new Promise((r) => { release = r }))
    const start = setup()
    const first = start('slack')
    await vi.advanceTimersByTimeAsync(0)
    calls.length = 0
    const second = await start('slack')
    expect(summary(second).slack).toBe('signing-in-slack')
    expect(calls).toEqual(['notify.progress(Waiting for Slack sign-in…)', 'store.get(p1)'])
    release('cancelled')
    await first
    // Guard released: a later start runs again.
    chrome.slack.mockResolvedValue('cancelled')
    calls.length = 0
    await start('slack')
    expect(calls).toContain(`chrome.slack(p1,hint=me@x.com,bounds=${B},parent=win)`)
  })

  it('profile not found', async () => {
    const start = setup({ profile: null })
    await expect(start('slack')).rejects.toThrow('Profile not found: p1')
    expect(calls).toEqual(['notify.progress(Waiting for Slack sign-in…)', 'store.get(p1)'])
  })

  it('no main window after Chrome success throws and leaves status busy', async () => {
    chrome.slack.mockResolvedValue('signed-in')
    const start = setup({ window: false })
    await expect(start('slack')).rejects.toThrow('Main window is not available')
    expect(calls).toEqual([
      'store.get(p1)',
      'store.get(p1)',
      'store.setSession(slack,signing-in-slack)',
      `chrome.slack(p1,hint=me@x.com,bounds=${B},parent=none)`,
      'store.setGoogle(signed-in)'
    ])
  })
})

describe('card app login (ProfileStartCardAppLogin)', () => {
  it('Slack: Google seeded to card, Chrome into the card partition, returns profile', async () => {
    chrome.slack.mockResolvedValue('signed-in')
    setup()
    const out = await startCard('slack')
    expect(out.id).toBe('p1')
    expect(calls).toEqual([
      'syncGoogleToCard(p1,c9,slack)',
      'notify.progress(Waiting for Slack sign-in for card…)',
      'store.get(p1)',
      `chrome.slack(p1,hint=me@x.com,bounds=${B},parent=win,key=card-c9,part=persist:card-c9-slack)`,
      'store.get(p1)'
    ])
  })

  it('Teams: card embed then load the Teams home page', async () => {
    setup()
    await startCard('teams', true)
    const def = JSON.stringify({ x: 300, y: 0, width: 1000, height: 900 })
    expect(calls).toEqual([
      'syncGoogleToCard(p1,c9,teams)',
      'notify.progress(Loading Microsoft Teams for card…)',
      `view.activateCardEmbed(p1,,${def},teams,c9)`,
      'view.getOrCreateCardView(c9,teams)',
      'card.loadURL(https://teams.microsoft.com/v2/)',
      'store.get(p1)'
    ])
  })

  it('WhatsApp: card embed then load WhatsApp Web', async () => {
    setup()
    await startCard('whatsapp')
    expect(calls).toEqual([
      'syncGoogleToCard(p1,c9,whatsapp)',
      'notify.progress(Loading WhatsApp for card…)',
      `view.activateCardEmbed(p1,,${B},whatsapp,c9)`,
      'view.getOrCreateCardView(c9,whatsapp)',
      'card.loadURL(https://web.whatsapp.com/)',
      'store.get(p1)'
    ])
  })

  it('no main window: embed apps skip the embed; unknown profile returns {}', async () => {
    setup({ window: false, profile: null })
    expect(await startCard('teams')).toEqual({})
    expect(calls).toEqual(['syncGoogleToCard(p1,c9,teams)', 'store.get(p1)'])
  })
})
