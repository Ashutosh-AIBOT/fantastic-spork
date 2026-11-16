/** Manifest types for cards and suites. Pure data; no Electron, no React. */
export const SUITE_GROUPS = ['full-control', 'website-scrapers', 'automation-flows'] as const
export type SuiteGroup = (typeof SUITE_GROUPS)[number]

export const SUITE_PROVIDES = [
  'session', 'observability', 'control-page', 'logs', 'agent', 'permissions', 'health', 'split'
] as const
export type SuiteProvides = (typeof SUITE_PROVIDES)[number]

/** A full-control suite must provide every one of these. */
export const FULL_CONTROL_REQUIRED: readonly SuiteProvides[] = [
  'session', 'observability', 'control-page', 'logs', 'agent', 'permissions', 'health'
]

export interface SuiteDescriptor {
  id: string
  group: SuiteGroup
  name: string
  version: string
  icon: string
  urlPatterns: { host: string; pathPrefix?: string }[]
  provides: SuiteProvides[]
  /** Actions the suite can be allowed to do, e.g. `send-messages`. */
  permissions: string[]
  needsLogin: boolean
}

/** One tab a preset opens. Same shape the freelancer layouts use today. */
export interface PresetTab {
  id: string
  name: string
  type: 'app' | 'link'
  appId?: 'slack' | 'teams' | 'whatsapp'
  url?: string
  icon?: string
}

/** A starting layout for a new card of this type (chosen in Global Settings, applied at creation). */
export interface CardPreset {
  id: string
  label: string
  tabs: PresetTab[]
}

export interface CardDescriptor {
  id: string
  name: string
  icon: string
  version: string
  /** Starting layouts. Dashboard and Xomni are always present; presets list only the extra tabs. */
  presets: CardPreset[]
  /** Preset used when Global Settings has no choice for this card type. */
  defaultPreset: string
  /** Suite names (`group/folder`) this card may switch on; `group/*` allows a whole group. */
  powers: { allowed: string[] }
  agent: { name: string }
}

/** `registry.json`: folder names only. */
export interface CollectionRegistry {
  cards: string[]
  /** `group/folder`, for example `full-control/slack`. */
  suites: string[]
}
