import { DEFAULT_BASE_APP_LAYOUT, type BaseAppLayoutKey } from '../shared/base-app-presets'

/** Bump when the default card layout changes; stored with the settings so a choice is migrated once. */
export const LAYOUT_DEFAULT_VERSION = 2

const VALID: readonly string[] = ['none', 'standard', 'extended', 'full', 'focus']

/**
 * Card layout from stored settings. A file written before the default became Option 2 (no version)
 * that still says Option 1 is moved to Option 2 once; from then on the owner's choice is kept.
 */
export function resolveBaseAppLayout(parsed: { baseAppLayout?: unknown; layoutDefaultVersion?: unknown }): BaseAppLayoutKey {
  const stored = typeof parsed.baseAppLayout === 'string' && VALID.includes(parsed.baseAppLayout)
    ? (parsed.baseAppLayout as BaseAppLayoutKey)
    : null
  if (!stored) return DEFAULT_BASE_APP_LAYOUT
  const migrated = typeof parsed.layoutDefaultVersion === 'number' && parsed.layoutDefaultVersion >= LAYOUT_DEFAULT_VERSION
  return stored === 'standard' && !migrated ? DEFAULT_BASE_APP_LAYOUT : stored
}
