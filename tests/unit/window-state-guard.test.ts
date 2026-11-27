import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GRACE_MS, guardViews, WindowStateGuard } from '../../src/main/ipc/window-state-guard'

/** A stand-in for the main BrowserWindow: the states and events the guard uses. */
class FakeWindow extends EventEmitter {
  contentView = {}
  maximized = true
  fullScreen = false
  isDestroyed = (): boolean => false
  isMaximized = (): boolean => this.maximized
  isFullScreen = (): boolean => this.fullScreen
  maximize = vi.fn(() => { this.maximized = true; this.emit('maximize') })
  restore = vi.fn()
  setFullScreen = vi.fn((on: boolean) => { this.fullScreen = on })
  /** What the window manager / Electron does on its own. */
  drop(): void { this.maximized = false; this.emit('unmaximize') }
}

let now = 1_000_000
const tick = async (ms = 0): Promise<void> => { now += ms; await new Promise((r) => setImmediate(r)) }

describe('window state guard: only the window buttons change the window size', () => {
  let logs: string[]
  let guard: WindowStateGuard
  let win: FakeWindow
  beforeEach(() => { logs = []; guard = new WindowStateGuard(() => now, (d) => logs.push(d)); win = new FakeWindow() })
  afterEach(() => vi.restoreAllMocks())

  it('a tab view shown (Hermes, Paperclip, OpenClaw…) that drops maximized is maximized again, and logged', async () => {
    guard.noteViewChange(win as never)
    await tick(300); win.drop(); await tick()
    expect(win.maximize).toHaveBeenCalledTimes(1)
    expect(win.maximized).toBe(true)
    expect(logs[0]).toMatch(/left maximized right after a tab view was shown/)
  })

  it('the Maximize/Restore button is the person\'s choice: never undone', async () => {
    guard.noteViewChange(win as never)
    await tick(100); guard.noteUserAction(); win.drop(); await tick()
    expect(win.maximize).not.toHaveBeenCalled()
    expect(logs).toEqual([])
  })

  it('later, unrelated changes (the person dragging the window down) are left alone', async () => {
    guard.noteViewChange(win as never)
    await tick(GRACE_MS + 50); win.drop(); await tick()
    expect(win.maximize).not.toHaveBeenCalled()
  })

  it('a window that was not maximized is not maximized by the guard', async () => {
    win.maximized = false
    guard.noteViewChange(win as never)
    await tick(10); win.emit('unmaximize'); await tick()
    expect(win.maximize).not.toHaveBeenCalled()
  })

  it('full screen dropped by a tab view comes back; a minimise right after a tab view is restored', async () => {
    win.maximized = false; win.fullScreen = true
    guard.noteViewChange(win as never)
    await tick(10); win.fullScreen = false; win.emit('leave-full-screen'); await tick()
    expect(win.setFullScreen).toHaveBeenCalledWith(true)
    win.emit('minimize'); await tick()
    expect(win.restore).toHaveBeenCalled()
  })

  it('guardViews: any view-manager call given the window counts as a view change; bounds updates do not', async () => {
    const calls: string[] = []
    const manager = { activateCardWebEmbed: (_id: string, w: unknown) => calls.push(`web:${w === win}`), updateBounds: (w: unknown) => calls.push(`bounds:${w === win}`) }
    const wrapped = guardViews(manager, guard)
    wrapped.updateBounds(win)
    await tick(10); win.drop(); await tick()
    expect(win.maximize).not.toHaveBeenCalled() // bounds update alone: not watched yet, nothing done
    win.maximized = true
    wrapped.activateCardWebEmbed('p', win)
    await tick(10); win.drop(); await tick()
    expect(calls).toEqual(['bounds:true', 'web:true'])
    expect(win.maximize).toHaveBeenCalledTimes(1)
  })
})
