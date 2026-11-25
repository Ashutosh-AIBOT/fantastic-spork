import type { BrowserWindow, Rectangle } from 'electron'
import { IpcChannels } from '../../shared/ipc-contract'
import { BrowserViewManager } from '../profiles/browser-view-manager'
import { isSystemId } from './visibility'

const PREFIX = 'card:link:sys-'
/** A page that was hidden (the tab was left, or the screen redrew) is closed after this long unless it is shown again. */
const CLOSE_AFTER_MS = 15_000

/**
 * Website tabs of the system's cards (Domain Scrapper) cost almost no memory: only one such page is alive at a time, it is closed as soon as the tab is left,
 * and no Google sign-in is copied into it (the system made the profile). Every other card behaves exactly as before.
 * For every page (any card) a picture of it is sent to the screen just before it is hidden, so a dropdown or window opening over it leaves a still page, not an empty area.
 */
export class LightBrowserViewManager extends BrowserViewManager {
  private closeTimer: ReturnType<typeof setTimeout> | null = null
  private hideSeq = 0

  private sendSnapshot(mainWindow: BrowserWindow, payload: unknown): void {
    try {
      if (!mainWindow.isDestroyed()) mainWindow.webContents.send(IpcChannels.EmbedSnapshot, payload)
    } catch {
      /* the window is closing */
    }
  }

  override setEmbedVisible(mainWindow: BrowserWindow, visible: boolean): void {
    const seq = ++this.hideSeq
    if (visible) { this.sendSnapshot(mainWindow, null); return super.setEmbedVisible(mainWindow, true) }
    const key = this.cardEmbedKey ?? this.activeKey
    const view = key ? this.views.get(key) : undefined
    if (this.embedHidden || !view || view.webContents.isDestroyed() || !mainWindow.contentView.children.includes(view)) {
      this.sendSnapshot(mainWindow, null)
      return super.setEmbedVisible(mainWindow, false)
    }
    const bounds = view.getBounds()
    void view.webContents.capturePage()
      .then((img) => { if (seq === this.hideSeq && !img.isEmpty()) this.sendSnapshot(mainWindow, { image: img.resize({ width: bounds.width }).toJPEG(72).toString('base64'), bounds }) })
      .catch(() => undefined)
      .finally(() => { if (seq === this.hideSeq) super.setEmbedVisible(mainWindow, false) })
  }

  override async activateCardWebEmbed(projectId: string, profileId: string, linkId: string, url: string, mainWindow: BrowserWindow, bounds: Rectangle): Promise<void> {
    if (!isSystemId(projectId)) return super.activateCardWebEmbed(projectId, profileId, linkId, url, mainWindow, bounds)
    if (this.closeTimer) { clearTimeout(this.closeTimer); this.closeTimer = null }
    await super.activateCardWebEmbed(projectId, '', linkId, url, mainWindow, bounds)
    this.closeSystemPages(mainWindow, `card:link:${projectId}:${linkId}`)
  }

  override clearCardSlackEmbed(mainWindow: BrowserWindow, targetKey?: string): void {
    this.hideSeq++
    this.sendSnapshot(mainWindow, null)
    super.clearCardSlackEmbed(mainWindow, targetKey)
    super.setEmbedVisible(mainWindow, false)
    if (this.closeTimer) clearTimeout(this.closeTimer)
    this.closeTimer = setTimeout(() => { this.closeTimer = null; this.closeSystemPages(mainWindow, null) }, CLOSE_AFTER_MS)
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
