import type { AppId, WorkspaceThemePayload } from '../../../shared/types'
import { setTheme } from './theme'

let lastPaintKey = ''

const CHROME_PROPS = [
  '--bg',
  '--surface-1',
  '--surface-2',
  '--border',
  '--accent',
  '--accent-hover',
  '--accent-pressed',
  '--accent-text',
  '--accent-label',
  '--accent-soft',
  '--sidebar'
] as const

function clearInlineChrome(root: HTMLElement): void {
  for (const prop of CHROME_PROPS) root.style.removeProperty(prop)
}

function resolvedTheme(): 'light' | 'dark' {
  const t = document.documentElement.dataset.theme
  if (t === 'light' || t === 'dark') return t
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } | null {
  const raw = hex.replace('#', '').trim()
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  const n = Number.parseInt(full, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function luminance(hex: string): number {
  const rgb = parseHexRgb(hex)
  if (!rgb) return 0
  const f = (c: number): number => {
    const x = c / 255
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * f(rgb.r) + 0.7152 * f(rgb.g) + 0.0722 * f(rgb.b)
}

const isNearWhite = (hex: string): boolean => luminance(hex) > 0.78
const isNearBlack = (hex: string): boolean => luminance(hex) < 0.04

function validSlackSidebar(hex: string | undefined, mode: 'light' | 'dark'): string | null {
  if (!hex || !parseHexRgb(hex) || isNearWhite(hex)) return null
  if (mode === 'light' && luminance(hex) > 0.9) return null
  if (mode === 'dark' && luminance(hex) > 0.35) return null
  return hex
}

function validSlackAccent(hex: string | undefined, mode: 'light' | 'dark'): string | null {
  if (!hex || !parseHexRgb(hex) || isNearWhite(hex) || isNearBlack(hex)) return null
  if (mode === 'light' && luminance(hex) > 0.62) return null
  return hex
}

export function applyDocumentTheme(preference: 'system' | 'light' | 'dark'): void {
  const root = document.documentElement
  setTheme(preference)
  if (!root.dataset.themeApp || root.dataset.themeApp === 'default') {
    lastPaintKey = ''
    clearInlineChrome(root)
  } else {
    const mode = resolvedTheme()
    root.dataset.themeChrome = mode
  }
}

/** Immediate soft brand tint via CSS [data-theme-app] tokens (zero-hex, WCAG AA in both themes). */
export function applyAppBrandTheme(appId: AppId, mode?: 'light' | 'dark'): void {
  const root = document.documentElement
  const m = mode ?? resolvedTheme()
  const key = `brand|${appId}|${m}`
  if (key === lastPaintKey && root.dataset.themeApp === appId && root.dataset.themeChrome === m) return
  lastPaintKey = key
  clearInlineChrome(root)
  root.dataset.themeApp = appId
  root.dataset.themeChrome = m
}

/** Apply sampled workspace colors (Slack) or brand defaults — cheap, idempotent, and WCAG AA safe. */
export function applyWorkspaceTheme(payload: WorkspaceThemePayload): void {
  if (payload.appId === 'default') {
    resetWorkspaceTheme()
    return
  }

  const dash = resolvedTheme()
  const sampled = payload.mode
  const mode: 'light' | 'dark' = dash === 'dark' ? 'dark' : sampled === 'dark' ? 'dark' : dash

  if (payload.appId !== 'slack' || (!payload.accent && !payload.sidebar)) {
    applyAppBrandTheme(payload.appId, mode)
    return
  }

  const root = document.documentElement
  const accent = validSlackAccent(payload.accent, mode)
  const sidebar = validSlackSidebar(payload.sidebar, mode)
  const key = `${payload.appId}|${accent ?? 'brand'}|${sidebar ?? 'brand'}|${mode}`
  if (key === lastPaintKey) return
  lastPaintKey = key

  clearInlineChrome(root)
  root.dataset.themeApp = payload.appId
  root.dataset.themeChrome = mode

  const dark = mode === 'dark'
  if (sidebar) {
    const baseSidebar = dark ? 'var(--char-800)' : 'var(--paper-100)'
    root.style.setProperty('--sidebar', `color-mix(in srgb, ${sidebar} ${dark ? '45%' : '30%'}, ${baseSidebar})`)
  }

  if (accent) {
    const lum = luminance(accent)
    const softened = `color-mix(in srgb, ${accent} 65%, var(--slack-accent))`
    const darkTextLabel = lum > 0.35
    const safeAccent = !darkTextLabel && lum > 0.17 ? `color-mix(in srgb, ${softened} 82%, black)` : softened
    const labelToken = darkTextLabel ? 'var(--ink-900)' : 'var(--paper-0)'
    const hoverTarget = darkTextLabel ? 'white' : 'black'
    const textColor = dark
      ? lum < 0.3
        ? `color-mix(in srgb, ${safeAccent} 55%, var(--char-50))`
        : safeAccent
      : lum > 0.17
        ? `color-mix(in srgb, ${safeAccent} 60%, var(--ink-900))`
        : safeAccent

    root.style.setProperty('--accent', safeAccent)
    root.style.setProperty('--accent-hover', `color-mix(in srgb, ${safeAccent} 88%, ${hoverTarget})`)
    root.style.setProperty('--accent-pressed', `color-mix(in srgb, ${safeAccent} 76%, ${hoverTarget})`)
    root.style.setProperty('--accent-text', textColor)
    root.style.setProperty('--accent-label', labelToken)
    root.style.setProperty('--accent-soft', `color-mix(in srgb, ${safeAccent} ${dark ? '18%' : '12%'}, transparent)`)
  }
}

export function resetWorkspaceTheme(): void {
  lastPaintKey = ''
  const root = document.documentElement
  clearInlineChrome(root)
  root.dataset.themeApp = 'default'
  delete root.dataset.themeChrome
}

export function applySidebarDensity(density: 'comfortable' | 'compact'): void {
  document.documentElement.dataset.density = density
}

export function applySidebarWidth(widthPx: number): void {
  const w = Math.min(1400, Math.max(220, Math.round(widthPx)))
  document.documentElement.style.setProperty('--w-sidebar', `${w}px`)
}
