import type { BrowserWindow } from 'electron'
import { cardActivity } from '../card-activity'

/**
 * Only the window buttons (and the person's own window-manager actions) change the window's size state.
 *
 * Seen on KDE Wayland (Electron, ozone=wayland): showing a tab's page view (Hermes, Paperclip, OpenClaw, any
 * website tab) can drop the window out of maximized, and Electron then restores its last normal size (1280×800),
 * which looks like the app "minimised itself". This guard notes when a tab view was just shown; if the window
 * leaves maximized / full screen / is minimised within GRACE_MS of that, and no window button was pressed, it puts
 * the window back and writes the event to the app activity log (so the cause can be traced).
 */
/**
 * Longer than the agent pages' 4 s status check (which re-shows the view each time), so the whole time an agent
 * tab is open is covered — and long enough that a heavier service's first, cold load (Hermes, Paperclip,
 * OpenClaw) still falls inside the window, not just a warm re-show.
 */
export const GRACE_MS = 15000

interface Shape { maximized: boolean; fullScreen: boolean }
type Log = (detail: string) => void

const defaultLog: Log = (detail) => { cardActivity()?.append([{ t: Date.now(), kind: 'log', cardId: 'app', level: 'app', detail, source: { layer: 'main', method: 'window.state-guard' } }]) }

export class WindowStateGuard {
  private viewChangeAt = -Infinity
  private userActionAt = -Infinity
  private last: Shape = { maximized: false, fullScreen: false }
  private readonly watched = new WeakSet<BrowserWindow>()

  constructor(private readonly now: () => number = Date.now, private readonly log: Log = defaultLog) {}

  /** A tab's page view was just shown, moved or swapped in this window. */
  noteViewChange(win: BrowserWindow | null | undefined): void {
    if (!win || win.isDestroyed()) return
    this.watch(win)
    this.viewChangeAt = this.now()
  }

  /** The person pressed a window button (minimise, maximise/restore, close): whatever follows is wanted. */
  noteUserAction(): void { this.userActionAt = this.now() }

  private unexpected(): boolean {
    const t = this.now()
    return t - this.viewChangeAt <= GRACE_MS && t - this.userActionAt > GRACE_MS
  }

  private watch(win: BrowserWindow): void {
    if (this.watched.has(win)) return
    this.watched.add(win)
    this.last = { maximized: win.isMaximized(), fullScreen: win.isFullScreen() }
    const keep = (): void => { if (!win.isDestroyed()) this.last = { maximized: win.isMaximized(), fullScreen: win.isFullScreen() } }
    win.on('maximize', keep)
    win.on('enter-full-screen', keep)
    win.on('unmaximize', () => {
      if (this.last.maximized && this.unexpected()) {
        this.log('window left maximized right after a tab view was shown (no window button pressed) — maximized again')
        setImmediate(() => { if (!win.isDestroyed()) win.maximize() })
        return
      }
      keep()
    })
    win.on('leave-full-screen', () => {
      if (this.last.fullScreen && this.unexpected()) {
        this.log('window left full screen right after a tab view was shown (no window button pressed) — full screen again')
        setImmediate(() => { if (!win.isDestroyed()) win.setFullScreen(true) })
        return
      }
      keep()
    })
    win.on('minimize', () => {
      if (this.unexpected()) {
        this.log('window was minimised right after a tab view was shown (no window button pressed) — restored')
        setImmediate(() => { if (!win.isDestroyed()) { win.restore(); if (this.last.maximized) win.maximize() } })
      }
    })
  }
}

/** The one guard of the app's main window. */
export const windowStateGuard = new WindowStateGuard()

const isWindow = (a: unknown): a is BrowserWindow => Boolean(a && typeof a === 'object' && 'contentView' in a && typeof (a as BrowserWindow).isMaximized === 'function')

/**
 * Wraps a view manager so every call that shows, swaps or hides a tab view in a window (it is given that window)
 * tells the guard first. Bounds updates (sent while the layout moves) are not view changes.
 */
export function guardViews<T extends object>(manager: T, guard: WindowStateGuard = windowStateGuard): T {
  return new Proxy(manager, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver) as unknown
      if (typeof value !== 'function' || (typeof prop === 'string' && /bounds/i.test(prop))) return value
      return (...args: unknown[]) => {
        const win = args.find(isWindow)
        if (win) guard.noteViewChange(win)
        return (value as (...a: unknown[]) => unknown).apply(target, args)
      }
    }
  })
}
