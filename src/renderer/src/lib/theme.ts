export type ThemePreference = 'dark' | 'light' | 'system'
export type ResolvedTheme = 'dark' | 'light'

const THEME_STORAGE_KEY = 'theme'

function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** Returns the saved theme preference ('dark' | 'light' | 'system'), defaulting to 'system'. */
export function getTheme(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light' || saved === 'system') return saved
  } catch {
    // Ignore storage unavailability
  }
  return 'system'
}

/** Resolves a theme preference to the concrete 'dark' or 'light' mode. */
export function resolveTheme(preference: ThemePreference = getTheme()): ResolvedTheme {
  if (preference === 'dark' || preference === 'light') return preference
  return systemPrefersDark() ? 'dark' : 'light'
}

/** Applies the theme to documentElement without throwing in SSR/non-DOM environments. */
export function applyThemeAttribute(preference: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(preference)
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = resolved
  }
  return resolved
}

/** Sets and persists the user's theme preference ('dark' | 'light' | 'system'). */
export function setTheme(preference: ThemePreference): ResolvedTheme {
  try {
    if (preference === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Ignore storage unavailability
  }
  return applyThemeAttribute(preference)
}

/** Initializes the document theme from storage/system and listens for OS theme changes. */
export function initTheme(): () => void {
  applyThemeAttribute(getTheme())
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  const onChange = (): void => {
    if (getTheme() === 'system') applyThemeAttribute('system')
  }
  mq.addEventListener?.('change', onChange)
  return () => mq.removeEventListener?.('change', onChange)
}

