import type { BrowserWindow, Rectangle } from 'electron'
import { BrowserViewManager } from '../profiles/browser-view-manager'
import { isSystemId } from './visibility'

const PREFIX = 'card:link:sys-'

/**
 * Website tabs of the system's cards (Domain Scrapper) cost almost no memory: only one such page is alive at a time, it is closed as soon as the tab is left,
 * and no Google sign-in is copied into it (the system made the profile). Every other card behaves exactly as before.
 */
export class LightBrowserViewManager extends BrowserViewManager {
  override async activateCardWebEmbed(projectId: string, profileId: string, linkId: string, url: string, mainWindow: BrowserWindow, bounds: Rectangle): Promise<void> {
    if (!isSystemId(projectId)) return super.activateCardWebEmbed(projectId, profileId, linkId, url, mainWindow, bounds)
    await super.activateCardWebEmbed(projectId, '', linkId, url, mainWindow, bounds)
    this.closeSystemPages(mainWindow, `card:link:${projectId}:${linkId}`)
  }

  override clearCardSlackEmbed(mainWindow: BrowserWindow, targetKey?: string): void {
    super.clearCardSlackEmbed(mainWindow, targetKey)
    this.closeSystemPages(mainWindow, null)
  }

  /** Closes every system-card page except `keep`. */
  closeSystemPages(mainWindow: BrowserWindow, keep: string | null): number {
    let closed = 0
    for (const key of [...this.views.keys()]) {
      if (!key.startsWith(PREFIX) || key === keep) continue
      const view = this.views.get(key)
      try { if (view && mainWindow.contentView.children.includes(view)) mainWindow.contentView.removeChildView(view) } catch { /* already detached */ }
      if (view && !view.webContents.isDestroyed()) view.webContents.close()
      this.views.delete(key)
      if (this.activeKey === key) this.activeKey = null
      if (this.secondaryKey === key) this.secondaryKey = null
      if (this.cardEmbedKey === key) this.cardEmbedKey = null
      closed += 1
    }
    return closed
  }
}
