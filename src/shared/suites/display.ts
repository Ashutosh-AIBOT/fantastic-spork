import { suiteRegistry } from './app-registry'
import type { SiteSuiteManifest } from './types'

/** What shows for an id that no suite owns (upwork, discord...). */
export const NEUTRAL_SUITE_ICON = '🔌'
export const NEUTRAL_SUITE_ACCENT = '#64748b'

/** The suite for a suite id or a platform id (`slack`, `teams`...), or undefined. Case-insensitive. */
function find(id: string | undefined | null): SiteSuiteManifest | undefined {
  const key = (id ?? '').toLowerCase()
  if (!key) return undefined
  return suiteRegistry.get(key) ?? suiteRegistry.list().find((s) => s.platformId === key)
}

/** Full display name (`Microsoft Teams`). Unknown id: `fallback`, else the id itself. */
export const suiteName = (id: string, fallback?: string): string => find(id)?.name ?? fallback ?? id

/** Short display name (`Teams`). Falls back to the full name, then like suiteName. */
export const suiteShortName = (id: string, fallback?: string): string => {
  const s = find(id)
  return s ? (s.shortName ?? s.name) : (fallback ?? id)
}

/** Icon (`📱`). Unknown id: `fallback`, else a neutral plug. */
export const suiteIcon = (id: string, fallback: string = NEUTRAL_SUITE_ICON): string => find(id)?.icon ?? fallback

/** Accent colour as `#rrggbb`. Unknown id (or no accent): `fallback`, else a neutral grey. */
export const suiteAccent = (id: string, fallback: string = NEUTRAL_SUITE_ACCENT): string => find(id)?.accent ?? fallback
