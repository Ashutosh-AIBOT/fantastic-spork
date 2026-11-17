import { BrowserWindow, Rectangle, WebContentsView } from 'electron'
import { log } from '../logging'
import { applyChromeSessionTweaks } from './session-partition'
import {
  syncGoogleSessionFromPartitionToProfile,
  watchPartitionForGoogleAuthUpdates
} from './google-session-sync'
import { removeSeededGoogleCookies } from './google-link-cookies'

export function customLinkKey(profileId: string, linkId: string): string {
  return `${profileId}:link:${linkId}`
}

export interface CustomLinkManagerContext {
  getView: (key: string) => WebContentsView | undefined
  setView: (key: string, view: WebContentsView) => void
  deleteView: (key: string) => void
  getActiveKey: () => string | null
  setActiveKey: (key: string | null) => void
  getCardEmbedKey: () => string | null
  clearCardEmbed: (mainWindow: BrowserWindow) => void
  setLastBounds: (bounds: Rectangle) => void
  isEmbedHidden: () => boolean
  noteActivity: () => void
  resetLastEmittedThemeKey: () => void
}

export class CustomLinkManager {
  constructor(private readonly ctx: CustomLinkManagerContext) {}

  activateCustomLink(
    profileId: string,
    linkId: string,
    url: string,
    mainWindow: BrowserWindow,
    bounds: Rectangle
  ): void {
    const key = customLinkKey(profileId, linkId)
    const partition = `persist:profile-${profileId}-link-${linkId}`
    applyChromeSessionTweaks(partition)

    if (profileId) {
      void removeSeededGoogleCookies(profileId, partition)
    }

    let view = this.ctx.getView(key)
    if (!view || view.webContents.isDestroyed()) {
      view = new WebContentsView({
        webPreferences: {
          partition,
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true
        }
      })
      view.setBackgroundColor('#0C0D11')

      if (profileId) {
        const unwatch = watchPartitionForGoogleAuthUpdates(partition, () => {
          void syncGoogleSessionFromPartitionToProfile(partition, profileId).catch(() => undefined)
        })
        view.webContents.on('destroyed', () => unwatch())
      }

      view.webContents.setWindowOpenHandler(({ url: openUrl }) => {
        void view?.webContents.loadURL(openUrl)
        return { action: 'deny' }
      })
      void view.webContents.loadURL(url)
      this.ctx.setView(key, view)
    } else {
      const currentUrl = view.webContents.getURL()
      if (url && url !== currentUrl && url !== 'about:blank') {
        void view.webContents.loadURL(url)
      }
    }

    this.ctx.setLastBounds(bounds)

    if (this.ctx.getCardEmbedKey()) {
      this.ctx.clearCardEmbed(mainWindow)
    }

    const activeKey = this.ctx.getActiveKey()
    if (activeKey && activeKey !== key) {
      const prev = this.ctx.getView(activeKey)
      if (prev && mainWindow.contentView.children.includes(prev)) {
        mainWindow.contentView.removeChildView(prev)
      }
      this.ctx.resetLastEmittedThemeKey()
    }

    this.ctx.setActiveKey(key)

    if (this.ctx.isEmbedHidden()) {
      log.info('custom link view activated (hidden for overlay)', { profileId, linkId })
      return
    }

    if (!mainWindow.contentView.children.includes(view)) {
      mainWindow.contentView.addChildView(view)
    }
    view.setBounds(bounds)
    this.ctx.noteActivity()
    log.info('custom link view activated', { profileId, linkId, url })
  }

  reloadCustomLink(profileId: string, linkId: string): void {
    const key = customLinkKey(profileId, linkId)
    const view = this.ctx.getView(key)
    if (view && !view.webContents.isDestroyed()) {
      view.webContents.reload()
      log.info('custom link view reloaded', { profileId, linkId })
    }
  }

  destroyCustomLink(profileId: string, linkId: string, mainWindow?: BrowserWindow): void {
    const key = customLinkKey(profileId, linkId)
    const view = this.ctx.getView(key)
    if (view) {
      if (mainWindow && mainWindow.contentView.children.includes(view)) {
        mainWindow.contentView.removeChildView(view)
      }
      if (!view.webContents.isDestroyed()) {
        view.webContents.close()
      }
      this.ctx.deleteView(key)
      if (this.ctx.getActiveKey() === key) {
        this.ctx.setActiveKey(null)
      }
      log.info('custom link view destroyed', { profileId, linkId })
    }
  }

  navigateCustomLink(profileId: string, linkId: string, direction: 'back' | 'forward'): void {
    const key = customLinkKey(profileId, linkId)
    const view = this.ctx.getView(key)
    if (view && !view.webContents.isDestroyed()) {
      if (direction === 'back' && view.webContents.canGoBack()) {
        view.webContents.goBack()
      } else if (direction === 'forward' && view.webContents.canGoForward()) {
        view.webContents.goForward()
      }
    }
  }
}
