import { afterEach, beforeEach, vi } from 'vitest'
import { IpcChannels } from '../../../src/shared/ipc-contract'
import { registerProfileIpc } from '../../../src/main/ipc/profiles.ipc'
import { calls, chrome, handlers } from './state'

/** Fakes and drivers for the login-shell characterization tests (the vi.mock calls live in each test file). */
export { calls, chrome }

export type App = 'slack' | 'teams' | 'whatsapp'
export type P = { id: string; displayName: string; googleAuthStatus: string; apps: Record<App, { sessionStatus: string }> }

export const BOUNDS = { x: 1, y: 2, width: 800, height: 600 }
export const B = JSON.stringify(BOUNDS)

export function makeProfile(over: Partial<Record<App, string>> = {}, google = 'signed-in'): P {
  return {
    id: 'p1',
    displayName: 'me@x.com',
    googleAuthStatus: google,
    apps: {
      slack: { sessionStatus: over.slack ?? 'not-signed-in' },
      teams: { sessionStatus: over.teams ?? 'not-signed-in' },
      whatsapp: { sessionStatus: over.whatsapp ?? 'not-signed-in' }
    }
  }
}

function makeStore(initial: P | null) {
  let p = initial ? structuredClone(initial) : null
  const snap = (): P => structuredClone(p!)
  return {
    get: async (id: string) => { calls.push(`store.get(${id})`); return p ? snap() : undefined },
    setSessionStatus: async (_id: string, app: App, s: string) => { calls.push(`store.setSession(${app},${s})`); p!.apps[app].sessionStatus = s; return snap() },
    forceSessionStatus: async (_id: string, app: App, s: string) => { calls.push(`store.forceSession(${app},${s})`); p!.apps[app].sessionStatus = s; return snap() },
    setGoogleAuthStatus: async (_id: string, s: string) => { calls.push(`store.setGoogle(${s})`); p!.googleAuthStatus = s; return snap() },
    forceGoogleAuthStatus: async (_id: string, s: string) => { calls.push(`store.forceGoogle(${s})`); p!.googleAuthStatus = s; return snap() },
    isUnsignedOrphan: () => false
  }
}

export function makeContents(url: string, opts: { loadFails?: boolean; verify?: boolean } = {}) {
  let current = url
  const c = {
    verify: opts.verify ?? true,
    isDestroyed: () => false,
    getURL: () => current,
    setUserAgent: () => undefined,
    on: () => undefined,
    removeListener: () => undefined,
    loadURL: (u: string) => {
      calls.push(`contents.loadURL(${u})`)
      if (opts.loadFails) return Promise.reject(new Error('load failed'))
      current = u
      return Promise.resolve()
    },
    executeJavaScript: () => Promise.resolve(c.verify)
  }
  return c
}

function makeWindow() {
  return {
    isDestroyed: () => false,
    getContentBounds: () => ({ x: 0, y: 0, width: 1300, height: 900 }),
    webContents: {
      send: (channel: string, payload: any) => {
        if (channel === IpcChannels.ProfileSessionStatusChanged) calls.push(`notify.status(${payload.appId}=${payload.sessionStatus})`)
        else if (channel === IpcChannels.ProfileUpdated) {
          const a = payload.apps
          calls.push(`notify.profile(google=${payload.googleAuthStatus},slack=${a.slack.sessionStatus},teams=${a.teams.sessionStatus},whatsapp=${a.whatsapp.sessionStatus})`)
        } else if (channel === IpcChannels.ProfileAuthProgress) calls.push(`notify.progress(${payload})`)
        else calls.push(`notify.other(${channel})`)
      }
    }
  }
}

function makeViews(contents: unknown, cardEmbedActive = false) {
  const b = (x: unknown) => JSON.stringify(x)
  return {
    setWorkspaceSeenHandler: () => undefined,
    setCardWorkspaceSeenHandler: () => undefined,
    setThemeHandler: () => undefined,
    isCardEmbedActive: () => { calls.push('view.isCardEmbedActive'); return cardEmbedActive },
    setEmbedVisible: (_w: unknown, v: boolean) => calls.push(`view.setEmbedVisible(${v})`),
    activate: (id: string, app: string, _w: unknown, bounds: unknown) => calls.push(`view.activate(${id},${app},${b(bounds)})`),
    getWebContents: (_id: string, app: string) => { calls.push(`view.getWebContents(${app})`); return contents },
    emitDefaultTheme: (_id: string, app: string) => calls.push(`view.emitDefaultTheme(${app})`),
    sampleAndEmitSlackTheme: async () => { calls.push('view.sampleSlackTheme') },
    ensureTeamsAppLoaded: async () => { calls.push('view.ensureTeamsAppLoaded') },
    activateCardSlackEmbed: async (id: string, team: string, _w: unknown, bounds: unknown, app: string, project: string) => {
      calls.push(`view.activateCardEmbed(${id},${team},${b(bounds)},${app},${project})`)
    },
    getOrCreateCardView: (project: string, app: string) => {
      calls.push(`view.getOrCreateCardView(${project},${app})`)
      return { webContents: { isDestroyed: () => false, loadURL: async (u: string) => { calls.push(`card.loadURL(${u})`) } } }
    }
  }
}

let startCardHandler: (payload: unknown) => Promise<unknown>
export const startCard = (appId: App, noBounds = false) =>
  startCardHandler({ projectId: 'c9', profileId: 'p1', appId, bounds: noBounds ? undefined : BOUNDS }) as Promise<P>

interface Setup { profile?: P | null; contents?: unknown; window?: boolean; cardEmbedActive?: boolean }

export function setup(s: Setup = {}) {
  const win = s.window === false ? null : makeWindow()
  registerProfileIpc({
    profileStore: makeStore(s.profile === undefined ? makeProfile() : s.profile) as any,
    browserViewManager: makeViews(s.contents ?? null, s.cardEmbedActive) as any,
    tokenStore: {} as any,
    getMainWindow: () => win as any
  })
  calls.length = 0
  startCardHandler = handlers.get(IpcChannels.ProfileStartCardAppLogin)!
  const start = handlers.get(IpcChannels.ProfileStartAppLogin)!
  return (appId: App, noBounds = false) => start({ profileId: 'p1', appId, bounds: noBounds ? undefined : BOUNDS }) as Promise<P>
}

/** Advance fake timers until the promise settles. */
export async function settle<T>(p: Promise<T>): Promise<T> {
  let done = false
  const out = p.finally(() => { done = true })
  for (let i = 0; i < 200 && !done; i++) await vi.advanceTimersByTimeAsync(100)
  return out
}

export function summary(p: P) {
  return { google: p.googleAuthStatus, slack: p.apps.slack.sessionStatus, teams: p.apps.teams.sessionStatus, whatsapp: p.apps.whatsapp.sessionStatus }
}

/** Fake timers and a clean recording for every test. */
export function useLoginHarness(): void {
  beforeEach(() => {
    vi.useFakeTimers()
    calls.length = 0
    chrome.slack.mockReset()
    chrome.google.mockReset()
  })
  afterEach(() => { vi.useRealTimers() })
}
