import { viewSandbox } from '../chromium-switches'
import { websiteTabPopupHandler } from './popup-policy'
import { WebContentsView } from 'electron'
import type { AppId } from '../../shared/types'
import { log } from '../logging'
import {
  applyChromeSessionTweaks,
  SLACK_CLIENT_URL,
  TEAMS_HOME_URL,
  WHATSAPP_WEB_URL
} from './session-partition'
import {
  syncGoogleSessionFromPartitionToProfile,
  watchPartitionForGoogleAuthUpdates
} from './google-session-sync'
import { removeSeededGoogleCookies } from './google-link-cookies'

export async function navigateCardEmbedApp(
  view: WebContentsView,
  appId: AppId,
  effectiveTeam: string,
  profileId: string,
  projectId: string | undefined,
  navigateToWorkspaceFn: (
    profileId: string,
    appId: AppId,
    input: { teamId: string }
  ) => Promise<string>
): Promise<void> {
  if (appId === 'slack') {
    const isRealTeamId = Boolean(effectiveTeam && /^T[A-Z0-9]+$/i.test(effectiveTeam))
    const currentUrl = view.webContents.getURL()
    if (isRealTeamId) {
      if (!currentUrl || !currentUrl.includes(effectiveTeam)) {
        if (projectId) {
          void view.webContents.loadURL(`https://app.slack.com/client/${effectiveTeam}`)
        } else {
          try {
            await navigateToWorkspaceFn(profileId, 'slack', { teamId: effectiveTeam })
          } catch (err) {
            log.warn('Card live slack navigate failed or partially loaded', {
              profileId,
              teamId: effectiveTeam,
              err: String(err)
            })
          }
        }
      }
    } else {
      if (!currentUrl || !currentUrl.includes('slack.com') || currentUrl.includes('/client/team')) {
        void view.webContents.loadURL(SLACK_CLIENT_URL)
      }
    }
  } else if (appId === 'whatsapp') {
    const currentUrl = view.webContents.getURL()
    if (!currentUrl || !currentUrl.includes('web.whatsapp.com')) {
      void view.webContents.loadURL(WHATSAPP_WEB_URL)
    }
  } else if (appId === 'teams') {
    const currentUrl = view.webContents.getURL() || ''
    const isKnownTeamsHost =
      currentUrl.includes('teams.microsoft.com') ||
      currentUrl.includes('teams.live.com') ||
      currentUrl.includes('login.microsoftonline.com') ||
      currentUrl.includes('login.live.com') ||
      currentUrl.includes('account.live.com') ||
      currentUrl.includes('login.microsoft.com')
    if (!currentUrl || currentUrl === 'about:blank' || !isKnownTeamsHost) {
      void view.webContents.loadURL(TEAMS_HOME_URL)
    }
  }
}

export function createCardWebEmbedView(
  profileId: string,
  linkId: string,
  url: string,
  /** The card's shared web session. Without it the tab keeps the old per-profile link session. */
  cardPartition?: string
): WebContentsView {
  const partition = cardPartition ?? `persist:profile-${profileId || 'default'}-link-${linkId}`
  applyChromeSessionTweaks(partition)

  if (profileId && !cardPartition) {
    void removeSeededGoogleCookies(profileId, partition)
  }

  const view = new WebContentsView({
    webPreferences: {
      partition,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: viewSandbox()
    }
  })
  view.setBackgroundColor('#0C0D11')

  if (profileId && !cardPartition) {
    const unwatch = watchPartitionForGoogleAuthUpdates(partition, () => {
      void syncGoogleSessionFromPartitionToProfile(partition, profileId).catch(() => undefined)
    })
    view.webContents.on('destroyed', () => unwatch())
  }

  view.webContents.setWindowOpenHandler(websiteTabPopupHandler(view.webContents))
  void view.webContents.loadURL(url)
  return view
}

/** A website tab asked for an address: load it when the view is blank, or when the address changed since the last request (for example a job opened from the Jobs page). */
export function loadIfRequested(seen: Map<string, string>, key: string, view: WebContentsView, url: string): void {
  const changed = seen.has(key) && seen.get(key) !== url
  seen.set(key, url)
  const current = view.webContents.getURL()
  if (!current || current === 'about:blank' || changed) void view.webContents.loadURL(url)
}
