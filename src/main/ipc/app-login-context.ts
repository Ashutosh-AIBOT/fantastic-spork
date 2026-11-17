/**
 * app-login-context.ts
 *
 * Builds the PlatformLoginContext the core lends a platform suite's login (see
 * shared/platforms/platform-login.ts): window, embed, Chrome, theme and status helpers bound to one
 * profile and one platform. The login shell itself is runAppLogin in profiles.ipc.ts.
 */
import type { BrowserWindow, WebContents } from 'electron'
import type { AppId, AppSessionStatus, ViewportBounds } from '../../shared/types'
import type { LoginWindow, PlatformLoginContext } from '../../shared/platforms/platform-login'
import { platformCaps } from '../../shared/suites'
import { log } from '../logging'
import { applyAppTweaks, type BrowserViewManager } from '../profiles/browser-view-manager'
import type { ProfileStore } from '../profiles/profile-store'
import { partitionForProfile } from '../profiles/session-partition'
import { closeChromeStayEmbed, runSlackChromeBrowserLogin } from '../profiles/chrome-browser-auth'

export interface AppLoginDeps {
  profileStore: ProfileStore
  browserViewManager: BrowserViewManager
  getMainWindow: () => BrowserWindow | null
}

export interface AppLoginTarget {
  profileId: string
  appId: AppId
  loginHint: string
  bounds?: ViewportBounds
  notifyStatus: (status: AppSessionStatus) => void
}

/** The renderer's rect, or the right pane of the window (300px sidebar). */
export function defaultBounds(mainWindow: BrowserWindow, bounds?: ViewportBounds): ViewportBounds {
  return (
    bounds ?? {
      x: 300,
      y: 0,
      width: Math.max(640, mainWindow.getContentBounds().width - 300),
      height: Math.max(480, mainWindow.getContentBounds().height)
    }
  )
}

const asLogin = (w: BrowserWindow): LoginWindow => w as unknown as LoginWindow
const asWindow = (w: LoginWindow): BrowserWindow => w as unknown as BrowserWindow

/** The context plus whether the login marked Google as signed in. */
export function appLoginContext(
  deps: AppLoginDeps,
  t: AppLoginTarget
): { ctx: PlatformLoginContext; googleMarked: () => boolean } {
  const { profileId, appId, bounds } = t
  const views = deps.browserViewManager
  let googleMarked = false
  const ctx: PlatformLoginContext = {
    profileId,
    homeUrl: platformCaps(appId).homeUrl,
    partition: partitionForProfile(profileId, appId),
    log,
    notifyStatus: t.notifyStatus,
    markGoogleSignedIn: async () => {
      await deps.profileStore.setGoogleAuthStatus(profileId, 'signed-in')
      googleMarked = true
    },
    requireWindow: (alsoWhenDestroyed = false) => {
      const win = deps.getMainWindow()
      if (!win || (alsoWhenDestroyed && win.isDestroyed())) {
        throw new Error('Main window is not available')
      }
      return asLogin(win)
    },
    liveWindow: () => {
      const win = deps.getMainWindow()
      return win && !win.isDestroyed() ? asLogin(win) : null
    },
    viewRect: (win) => defaultBounds(asWindow(win), bounds),
    closeChromeOverlay: () => {
      closeChromeStayEmbed()
    },
    showEmbed: (win, rect) => {
      views.setEmbedVisible(asWindow(win), true)
      views.activate(profileId, appId, asWindow(win), rect)
    },
    isCardEmbedActive: () => views.isCardEmbedActive(),
    embedPage: () => views.getWebContents(profileId, appId) ?? null,
    tweakPage: (page) => applyAppTweaks(appId, page as WebContents),
    emitDefaultTheme: () => views.emitDefaultTheme(profileId, appId),
    sampleTheme: () => {
      void views.sampleAndEmitSlackTheme(profileId)
    },
    waitAppLoaded: () => views.ensureTeamsAppLoaded(profileId),
    chromeLogin: () =>
      runSlackChromeBrowserLogin(profileId, {
        parentWindow: deps.getMainWindow(),
        loginHint: t.loginHint,
        contentBounds: bounds
      })
  }
  return { ctx, googleMarked: () => googleMarked }
}
