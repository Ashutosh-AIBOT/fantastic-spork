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

import { B, calls, makeContents, makeProfile, settle, setup, summary, useLoginHarness } from './profiles-login-shell/harness'

useLoginHarness()

describe('Teams login (Microsoft in the embed)', () => {
  it('success: busy status, embed, flow, ensure loaded, re-embed, settle, signed-in', async () => {
    const contents = makeContents('https://teams.microsoft.com/v2/')
    const start = setup({ profile: makeProfile({ teams: 'signing-in' }), contents })
    const out = await settle(start('teams'))
    expect(summary(out).teams).toBe('signed-in')
    expect(calls).toEqual([
      'store.get(p1)',
      'store.forceSession(teams,not-signed-in)',
      'store.setSession(teams,signing-in)',
      'notify.status(teams=signing-in)',
      'notify.profile(google=signed-in,slack=not-signed-in,teams=signing-in,whatsapp=not-signed-in)',
      'chrome.closeStayEmbed',
      'view.setEmbedVisible(true)',
      `view.activate(p1,teams,${B})`,
      'view.getWebContents(teams)',
      'notify.status(teams=signing-in)',
      'notify.status(teams=signing-in)',
      'view.ensureTeamsAppLoaded',
      'view.setEmbedVisible(true)',
      `view.activate(p1,teams,${B})`,
      'store.forceSession(teams,signed-in)',
      'notify.status(teams=signed-in)',
      'notify.profile(google=signed-in,slack=not-signed-in,teams=signed-in,whatsapp=not-signed-in)'
    ])
  })

  it('failed auth (home page will not load): not-signed-in, default bounds', async () => {
    const contents = makeContents('about:blank', { loadFails: true })
    const start = setup({ contents })
    const out = await settle(start('teams', true))
    expect(summary(out).teams).toBe('not-signed-in')
    const def = JSON.stringify({ x: 300, y: 0, width: 1000, height: 900 })
    expect(calls).toEqual([
      'store.get(p1)',
      'store.setSession(teams,signing-in)',
      'notify.status(teams=signing-in)',
      'notify.profile(google=signed-in,slack=not-signed-in,teams=signing-in,whatsapp=not-signed-in)',
      'chrome.closeStayEmbed',
      'view.setEmbedVisible(true)',
      `view.activate(p1,teams,${def})`,
      'view.getWebContents(teams)',
      'notify.status(teams=signing-in)',
      'contents.loadURL(https://teams.microsoft.com/v2/)',
      'store.forceSession(teams,not-signed-in)',
      'notify.status(teams=not-signed-in)',
      'notify.profile(google=signed-in,slack=not-signed-in,teams=not-signed-in,whatsapp=not-signed-in)'
    ])
  })

  it('missing embed contents throws after the busy status', async () => {
    const start = setup({ contents: null })
    await expect(start('teams')).rejects.toThrow('Teams embed is not available')
    expect(calls.at(-1)).toBe('view.getWebContents(teams)')
  })

  it('no main window throws after the busy status', async () => {
    const start = setup({ window: false })
    await expect(start('teams')).rejects.toThrow('Main window is not available')
    expect(calls).toEqual(['store.get(p1)', 'store.setSession(teams,signing-in)'])
  })

  it('in-flight re-entry returns the current profile', async () => {
    const contents = makeContents('https://teams.microsoft.com/v2/', { verify: false })
    const start = setup({ contents })
    const first = start('teams')
    await vi.advanceTimersByTimeAsync(0)
    calls.length = 0
    const second = await start('teams')
    expect(summary(second).teams).toBe('signing-in')
    expect(calls).toEqual(['store.get(p1)'])
    contents.verify = true
    expect(summary(await settle(first)).teams).toBe('signed-in')
  })

  it('profile not found', async () => {
    const start = setup({ profile: null })
    await expect(start('teams')).rejects.toThrow('Profile not found: p1')
    expect(calls).toEqual(['store.get(p1)'])
  })
})

describe('WhatsApp login (QR in the embed)', () => {
  it('success: busy status (no profile notify), embed, theme, QR wait, signed-in', async () => {
    const contents = makeContents('https://web.whatsapp.com/')
    const start = setup({ profile: makeProfile({ whatsapp: 'signing-in' }), contents })
    const out = await settle(start('whatsapp'))
    expect(summary(out).whatsapp).toBe('signed-in')
    expect(calls).toEqual([
      'store.get(p1)',
      'store.forceSession(whatsapp,not-signed-in)',
      'store.setSession(whatsapp,signing-in)',
      'notify.status(whatsapp=signing-in)',
      'chrome.closeStayEmbed',
      'view.setEmbedVisible(true)',
      `view.activate(p1,whatsapp,${B})`,
      'view.emitDefaultTheme(whatsapp)',
      'view.getWebContents(whatsapp)',
      'store.forceSession(whatsapp,signed-in)',
      'notify.status(whatsapp=signed-in)',
      'notify.profile(google=signed-in,slack=not-signed-in,teams=not-signed-in,whatsapp=signed-in)'
    ])
  })

  it('failed auth (page will not load): not-signed-in', async () => {
    const contents = makeContents('about:blank', { loadFails: true })
    const start = setup({ contents })
    const out = await settle(start('whatsapp'))
    expect(summary(out).whatsapp).toBe('not-signed-in')
    expect(calls).toEqual([
      'store.get(p1)',
      'store.setSession(whatsapp,signing-in)',
      'notify.status(whatsapp=signing-in)',
      'chrome.closeStayEmbed',
      'view.setEmbedVisible(true)',
      `view.activate(p1,whatsapp,${B})`,
      'view.emitDefaultTheme(whatsapp)',
      'view.getWebContents(whatsapp)',
      'contents.loadURL(https://web.whatsapp.com/)',
      'store.forceSession(whatsapp,not-signed-in)',
      'notify.status(whatsapp=not-signed-in)',
      'notify.profile(google=signed-in,slack=not-signed-in,teams=not-signed-in,whatsapp=not-signed-in)'
    ])
  })

  it('missing embed contents throws', async () => {
    const start = setup({ contents: null })
    await expect(start('whatsapp')).rejects.toThrow('WhatsApp view failed to create')
  })

  it('no main window throws after the busy status', async () => {
    const start = setup({ window: false })
    await expect(start('whatsapp')).rejects.toThrow('Main window is not available')
    expect(calls).toEqual(['store.get(p1)', 'store.setSession(whatsapp,signing-in)'])
  })

  it('in-flight re-entry returns the current profile', async () => {
    const contents = makeContents('https://web.whatsapp.com/', { verify: false })
    const start = setup({ contents })
    const first = start('whatsapp')
    await vi.advanceTimersByTimeAsync(0)
    calls.length = 0
    const second = await start('whatsapp')
    expect(summary(second).whatsapp).toBe('signing-in')
    expect(calls).toEqual(['store.get(p1)'])
    contents.verify = true
    expect(summary(await settle(first)).whatsapp).toBe('signed-in')
  })

  it('profile not found', async () => {
    const start = setup({ profile: null })
    await expect(start('whatsapp')).rejects.toThrow('Profile not found: p1')
    expect(calls).toEqual(['store.get(p1)'])
  })
})
