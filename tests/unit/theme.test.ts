// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getTheme, initTheme, resolveTheme, setTheme } from '../../src/renderer/src/lib/theme'
import {
  applyAppBrandTheme,
  applyDocumentTheme,
  applySidebarWidth,
  applyWorkspaceTheme,
  resetWorkspaceTheme
} from '../../src/renderer/src/lib/workspace-theme'

function mockMatchMedia(prefersDark: boolean) {
  const listeners: Array<(e: MediaQueryListEvent) => void> = []
  const mql = {
    matches: prefersDark,
    media: '(prefers-color-scheme: dark)',
    addEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => listeners.push(fn),
    removeEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => {
      const idx = listeners.indexOf(fn)
      if (idx >= 0) listeners.splice(idx, 1)
    }
  }
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    ...mql,
    matches: query.includes('dark') ? mql.matches : !mql.matches
  }))
  return {
    emit(nextDark: boolean) {
      mql.matches = nextDark
      for (const fn of [...listeners]) fn({ matches: nextDark } as MediaQueryListEvent)
    },
    listenerCount: () => listeners.length
  }
}

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('theme module (T-12)', () => {
  it('defaults to system and resolves from prefers-color-scheme', () => {
    mockMatchMedia(false)
    expect(getTheme()).toBe('system')
    expect(resolveTheme()).toBe('light')

    mockMatchMedia(true)
    expect(resolveTheme()).toBe('dark')
  })

  it('persists explicit dark/light choices and removes storage key on system', () => {
    mockMatchMedia(false)
    expect(setTheme('dark')).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(getTheme()).toBe('dark')

    expect(setTheme('light')).toBe('light')
    expect(localStorage.getItem('theme')).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')

    expect(setTheme('system')).toBe('light')
    expect(localStorage.getItem('theme')).toBeNull()
    expect(getTheme()).toBe('system')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('initTheme applies initial theme and tracks OS changes only when in system mode', () => {
    const media = mockMatchMedia(false)
    const cleanup = initTheme()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(media.listenerCount()).toBe(1)

    media.emit(true)
    expect(document.documentElement.dataset.theme).toBe('dark')

    setTheme('light')
    media.emit(false)
    expect(document.documentElement.dataset.theme).toBe('light')
    media.emit(true)
    expect(document.documentElement.dataset.theme).toBe('light')

    cleanup()
    expect(media.listenerCount()).toBe(0)
  })
})

describe('workspace-theme wiring', () => {
  it('applyDocumentTheme persists explicit choice via setTheme and clears default sidebar tint', () => {
    mockMatchMedia(false)
    document.documentElement.style.setProperty('--sidebar', '#123456')
    applyDocumentTheme('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.style.getPropertyValue('--sidebar')).toBe('')

    applyDocumentTheme('system')
    expect(localStorage.getItem('theme')).toBeNull()
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('applySidebarWidth clamps and writes canonical --w-sidebar token', () => {
    applySidebarWidth(100)
    expect(document.documentElement.style.getPropertyValue('--w-sidebar')).toBe('220px')

    applySidebarWidth(312.6)
    expect(document.documentElement.style.getPropertyValue('--w-sidebar')).toBe('313px')

    applySidebarWidth(2000)
    expect(document.documentElement.style.getPropertyValue('--w-sidebar')).toBe('1400px')
  })

  it('applyAppBrandTheme and resetWorkspaceTheme toggle [data-theme-app] and clear inline overrides', () => {
    mockMatchMedia(false)
    setTheme('light')
    applyAppBrandTheme('slack', 'light')
    const root = document.documentElement
    expect(root.dataset.themeApp).toBe('slack')
    expect(root.dataset.themeChrome).toBe('light')
    expect(root.style.getPropertyValue('--accent')).toBe('')
    expect(root.style.getPropertyValue('--sidebar')).toBe('')

    applyWorkspaceTheme({ profileId: 'p1', appId: 'slack', accent: '#25d366', sidebar: '#111b21', mode: 'dark' })
    expect(root.dataset.themeApp).toBe('slack')
    expect(root.dataset.themeChrome).toBe('dark')
    expect(root.style.getPropertyValue('--accent-label')).toBe('var(--ink-900)')
    expect(root.style.getPropertyValue('--accent-text')).not.toBe('')
    expect(root.style.getPropertyValue('--sidebar')).toContain('var(--char-800)')

    resetWorkspaceTheme()
    expect(root.dataset.themeApp).toBe('default')
    expect(root.dataset.themeChrome).toBeUndefined()
    expect(root.style.getPropertyValue('--accent')).toBe('')
    expect(root.style.getPropertyValue('--accent-text')).toBe('')
    expect(root.style.getPropertyValue('--accent-label')).toBe('')
    expect(root.style.getPropertyValue('--sidebar')).toBe('')
  })
})

