// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'

describe('nav mode', () => {
  beforeEach(() => { localStorage.clear() })
  it('starts in Working Space, remembers a change, and restores it on the next start', async () => {
    const first = await import('../../src/renderer/src/lib/nav-mode')
    expect(first.useNavMode.getState().mode).toBe('company')
    first.useNavMode.getState().setMode('home')
    expect(localStorage.getItem('cosmic:nav-mode')).toBe('home')
    const { vi } = await import('vitest')
    vi.resetModules()
    const next = await import('../../src/renderer/src/lib/nav-mode')
    expect(next.useNavMode.getState().mode).toBe('home')
  })
  it('keeps working when storage is blocked', async () => {
    const { vi } = await import('vitest')
    vi.resetModules()
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    const m = await import('../../src/renderer/src/lib/nav-mode')
    expect(() => m.useNavMode.getState().setMode('home')).not.toThrow()
    expect(m.useNavMode.getState().mode).toBe('home')
    spy.mockRestore()
  })
})
