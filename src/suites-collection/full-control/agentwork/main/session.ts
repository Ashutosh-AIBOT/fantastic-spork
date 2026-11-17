import { BrowserWindow, session } from 'electron'
import { applyChromeSessionTweaks } from '../../../../main/profiles/session-partition'
import {
  syncGoogleSessionFromPartitionToProfile,
  watchPartitionForGoogleAuthUpdates
} from '../../../../main/profiles/google-session-sync'
import { removeSeededGoogleCookies } from '../../../../main/profiles/google-link-cookies'
import type { PortalFetch } from './portal-http'

/**
 * The AgentWork web session. With a profile it is the SAME partition the AgentWork tab uses
 * (`persist:profile-<profile>-link-agentwork`), so signing in in the tab also signs in the panel and the
 * chat commands. Without one it falls back to a per-card session.
 */
export function partitionForAgentWork(projectId: string, profileId?: string): string {
  return profileId
    ? `persist:profile-${profileId}-link-agentwork`
    : `persist:card-${projectId}-agentwork`
}

export function fetchForCard(projectId: string, profileId?: string): PortalFetch {
  const partition = partitionForAgentWork(projectId, profileId)
  applyChromeSessionTweaks(partition)
  if (profileId) {
    void removeSeededGoogleCookies(profileId, partition)
  }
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
  if (profileId) {
    await removeSeededGoogleCookies(profileId, partition)
  }
  const win = new BrowserWindow({
    width: 520,
    height: 760,
    title: 'Sign in to AgentWork',
    autoHideMenuBar: true,
    webPreferences: { partition, sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  openWindows.set(partition, win)

  const unwatch = profileId
    ? watchPartitionForGoogleAuthUpdates(partition, () => {
        void syncGoogleSessionFromPartitionToProfile(partition, profileId).catch(() => undefined)
      })
    : () => {}

  win.on('closed', () => {
    openWindows.delete(partition)
    unwatch()
    if (profileId) {
      void syncGoogleSessionFromPartitionToProfile(partition, profileId).catch(() => undefined)
    }
  })
  // Pop-ups used by the sign-in flow stay in this window; only https is followed.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void win.loadURL(url)
    return { action: 'deny' }
  })
  await win.loadURL(baseUrl)
}
