import { vi } from 'vitest'
import { calls, chrome, handlers } from './state'

/** Module factories for vi.mock in the login-shell tests. Each records into `calls`. */
export const electron = (real: Record<string, unknown>) => ({
  ...real,
  session: { fromPartition: () => ({ clearStorageData: async () => undefined }) },
  ipcMain: { handle: vi.fn(), on: vi.fn() },
  app: { getPath: () => '/tmp', isPackaged: false, on: vi.fn() }
})

export const logging = {
  log: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }
}

export const handle = {
  handleInvoke: (channel: string, fn: (payload: unknown) => Promise<unknown>) => handlers.set(channel, fn),
  handleInvokeWithEvent: vi.fn()
}

export const chromeAuth = {
  closeChromeStayEmbed: () => { calls.push('chrome.closeStayEmbed'); return false },
  cancelChromeBrowserAuth: () => false,
  confirmChromeBrowserAuthDone: () => false,
  syncChromeBrowserBounds: () => undefined,
  runSlackChromeBrowserLogin: (id: string, o: Record<string, unknown>) => {
    const card = o.chromeKey ? `,key=${o.chromeKey},part=${o.targetPartition}` : ''
    calls.push(`chrome.slack(${id},hint=${o.loginHint},bounds=${JSON.stringify(o.contentBounds)},parent=${o.parentWindow ? 'win' : 'none'}${card})`)
    return chrome.slack()
  },
  runGoogleChromeBrowserLogin: (id: string, o: Record<string, unknown>) => {
    calls.push(`chrome.google(${id},hint=${o.loginHint})`)
    return chrome.google()
  }
}

export const googleSync = {
  syncGoogleSessionFromProfileToCard: async (id: string, card: string, app: string) => { calls.push(`syncGoogleToCard(${id},${card},${app})`) },
  syncGoogleSessionToAllProfilePartitions: async () => undefined,
  syncGoogleSessionToPartition: async (id: string) => { calls.push(`syncGoogle(${id})`) }
}
