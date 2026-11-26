import {
  BASE_CARD_LEVELS,
  isValidCardLevel,
  type BaseCardTab,
  type CardLevelId,
  type L6CelestialKind
} from './card-levels'

export interface L6KindStyle {
  icon: string
  accent: string
  defaultTabs: readonly BaseCardTab[]
}

const DEFAULT_TABS: readonly BaseCardTab[] = BASE_CARD_LEVELS.L6.defaultTabs

export const L6_KIND_DEFAULTS: Record<L6CelestialKind, L6KindStyle> = {
  planet: { icon: '🪐', accent: '56, 189, 248', defaultTabs: DEFAULT_TABS },
  star: { icon: '☀️', accent: '250, 204, 21', defaultTabs: DEFAULT_TABS },
  moon: { icon: '🌙', accent: '148, 163, 184', defaultTabs: DEFAULT_TABS },
  celestial: { icon: '✨', accent: '168, 85, 247', defaultTabs: DEFAULT_TABS }
}

/** Returns the default icon, accent, and tabs for an L6 celestial kind (custom kinds fall back to `celestial`). */
export function l6KindStyle(kind?: string): L6KindStyle {
  if (kind && kind in L6_KIND_DEFAULTS) return L6_KIND_DEFAULTS[kind as L6CelestialKind]
  return L6_KIND_DEFAULTS.celestial
}

/** Infers the L6 kind when creating well-known bodies like Sun, Moon, Mars/Mangal, or keeps an explicit kind. */
export function inferL6Kind(name: string, explicitKind?: string): string {
  const clean = explicitKind?.trim()
  if (clean) return clean
  const lower = name.trim().toLowerCase()
  if (lower === 'sun' || lower === 'sol' || lower === 'surya') return 'star'
  if (lower === 'moon' || lower === 'luna' || lower === 'chandra') return 'moon'
  return 'planet'
}

/** Rejects any card record that has no valid level in L1–L12. */
export function assertKnownLevel(record: { level?: string | null }): CardLevelId {
  if (!record?.level || !isValidCardLevel(record.level)) {
    throw new Error(`Card has no valid level (expected L1–L12, got ${String(record?.level)}).`)
  }
  return record.level
}

/** Read-time migration: treats legacy records without level/baseId/customFields as created from `defaultLevel`. */
export function migrateCardLevelRecord<T extends Record<string, unknown>>(
  record: T,
  defaultLevel: CardLevelId
): T & { level: CardLevelId; baseId: CardLevelId; customFields: Record<string, string> } {
  const level = typeof record.level === 'string' && isValidCardLevel(record.level) ? record.level : defaultLevel
  const baseId = typeof record.baseId === 'string' && isValidCardLevel(record.baseId) ? record.baseId : level
  const customFields =
    record.customFields && typeof record.customFields === 'object' && !Array.isArray(record.customFields)
      ? (record.customFields as Record<string, string>)
      : {}
  return { ...record, level, baseId, customFields }
}

/**
 * Write-time guard for every store: a record without a level gets its store's level (it was created there),
 * a record with an unknown level ("L13", "x") is refused. Nothing level-less or wrong-level reaches disk.
 */
export function stampKnownLevel<T extends object>(record: T, defaultLevel: CardLevelId): T & { level: CardLevelId; baseId: CardLevelId; customFields: Record<string, string> } {
  const raw = (record as { level?: unknown }).level
  if (raw !== undefined && raw !== null && raw !== '') assertKnownLevel({ level: String(raw) })
  const stamped = migrateCardLevelRecord(record as unknown as Record<string, unknown>, defaultLevel) as unknown as T & { level: CardLevelId; baseId: CardLevelId; customFields: Record<string, string> }
  assertKnownLevel(stamped)
  return stamped
}
