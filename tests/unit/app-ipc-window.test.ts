import { describe, expect, it } from 'vitest'
import { nextMaximizeAction } from '../../src/main/ipc/app.ipc'

describe('nextMaximizeAction: what the single Maximize/Restore button should do next', () => {
  it('a minimised window is restored, not re-maximized blindly (Wayland/KDE does not reliably un-minimize via maximize() alone)', () => {
    expect(nextMaximizeAction({ minimized: true, maximized: false, fillsWorkArea: false })).toBe('restore')
    expect(nextMaximizeAction({ minimized: true, maximized: true, fillsWorkArea: true })).toBe('restore')
  })

  it('a normal (not maximized, not minimized) window maximizes', () => {
    expect(nextMaximizeAction({ minimized: false, maximized: false, fillsWorkArea: false })).toBe('maximize-from-normal')
  })

  it('a maximized window that truly fills the work area restores to normal size', () => {
    expect(nextMaximizeAction({ minimized: false, maximized: true, fillsWorkArea: true })).toBe('unmaximize')
  })

  it('a maximized window whose bounds do not fill the work area (multi-monitor edge case) re-maximizes cleanly', () => {
    expect(nextMaximizeAction({ minimized: false, maximized: true, fillsWorkArea: false })).toBe('remaximize')
  })
})
