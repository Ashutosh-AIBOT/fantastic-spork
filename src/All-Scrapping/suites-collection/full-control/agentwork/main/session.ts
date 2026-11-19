import { BrowserWindow, session } from 'electron'
import { applyChromeSessionTweaks } from '../../../../../main/profiles/session-partition'
import { partitionOfCardTab } from '../../../../../main/profiles/card-session-registry'
import type { PortalFetch } from './portal-http'

/**
 * The AgentWork web session. With a profile it is the card's web session, the SAME one the AgentWork tab (and every other tab of the card) uses, so signing in
 * in the tab also signs in the panel and the chat commands, and the card's Google login is already in it. Without a profile it is a session of its own.
 */
export function partitionForAgentWork(projectId: string, profileId?: string): string {
  return profileId ? partitionOfCardTab(projectId, 'web') : `persist:card-${projectId}-agentwork`
}

export function fetchForCard(projectId: string, profileId?: string): PortalFetch {
  const partition = partitionForAgentWork(projectId, profileId)
  applyChromeSessionTweaks(partition)
  const ses = session.fromPartition(partition)
  return (url, init) => ses.fetch(url, init)
}

const openWindows = new Map<string, BrowserWindow>()

/** Opens the portal in a sandboxed window that shares the card's AgentWork session, so signing in works. */
export async function openSignInWindow(
  projectId: string,
  baseUrl: string,
  profileId?: string
): Promise<void> {
  const partition = partitionForAgentWork(projectId, profileId)
  const existing = openWindows.get(partition)
  if (existing && !existing.isDestroyed()) {
    existing.focus()
    return
  }
  applyChromeSessionTweaks(partition)
  const win = new BrowserWindow({
    width: 520,
    height: 760,
    title: 'Sign in to AgentWork',
    autoHideMenuBar: true,
    webPreferences: { partition, sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  openWindows.set(partition, win)

  win.on('closed', () => { openWindows.delete(partition) })
  // Pop-ups used by the sign-in flow stay in this window; only https is followed.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void win.loadURL(url)
    return { action: 'deny' }
  })
  await win.loadURL(baseUrl)
}
