import { BrowserWindow, session } from 'electron'
import { applyChromeSessionTweaks } from '../profiles/session-partition'
import type { PortalFetch } from './portal-http'

/** Same partition string the original suite used; one isolated session per dashboard card. */
export function partitionForAgentWork(projectId: string): string {
  return `persist:card-${projectId}-agentwork`
}

export function fetchForCard(projectId: string): PortalFetch {
  const partition = partitionForAgentWork(projectId)
  applyChromeSessionTweaks(partition)
  const ses = session.fromPartition(partition)
  return (url, init) => ses.fetch(url, init)
}

const openWindows = new Map<string, BrowserWindow>()

/** Opens the portal in a sandboxed window that shares the card's AgentWork session, so signing in works. */
export async function openSignInWindow(projectId: string, baseUrl: string): Promise<void> {
  const existing = openWindows.get(projectId)
  if (existing && !existing.isDestroyed()) {
    existing.focus()
    return
  }
  const partition = partitionForAgentWork(projectId)
  applyChromeSessionTweaks(partition)
  const win = new BrowserWindow({
    width: 520,
    height: 760,
    title: 'Sign in to AgentWork',
    autoHideMenuBar: true,
    webPreferences: { partition, sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  openWindows.set(projectId, win)
  win.on('closed', () => openWindows.delete(projectId))
  // Pop-ups used by the sign-in flow stay in this window; only https is followed.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void win.loadURL(url)
    return { action: 'deny' }
  })
  await win.loadURL(baseUrl)
}
