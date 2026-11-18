/** Manifest types for cards and suites. Pure data; no Electron, no React. */
export const SUITE_GROUPS = ['full-control', 'website-scrapers', 'domains-scrapper', 'jobportals-scrapper', 'leads-scrapper', 'automation-flows'] as const
export type SuiteGroup = (typeof SUITE_GROUPS)[number]

export const SUITE_PROVIDES = [
  'session', 'observability', 'control-page', 'logs', 'agent', 'permissions', 'health', 'split'
] as const
export type SuiteProvides = (typeof SUITE_PROVIDES)[number]

/** A full-control suite must provide every one of these. */
export const FULL_CONTROL_REQUIRED: readonly SuiteProvides[] = [
  'session', 'observability', 'control-page', 'logs', 'agent', 'permissions', 'health'
]

/** Tiers a suite can reach. Only 0 is required; each tier adds parts (see .scratch/architecture-v2/SUITE-PACKAGE-PLAN.md). */
export const SUITE_TIERS = [0, 1, 2, 3, 4] as const
export type SuiteTier = (typeof SUITE_TIERS)[number]

/** The six right-rail buttons a suite fills: 4 for the current tab, 2 for the current agent. */
export const SUITE_SLOTS = ['controlPage', 'apis', 'storage', 'security', 'agentPrompt', 'agentWorking'] as const
export type SuiteSlot = (typeof SUITE_SLOTS)[number]

/** From this tier up, every slot is supplied by the suite or marked `generic`. */
export const SLOT_TIER: SuiteTier = 2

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
  /** Highest tier the suite implements. Left out = not declared yet (no tier checks). */
  tier?: SuiteTier
  /** Parts of the suite: name -> path inside the suite folder. A slot is the key `slot.<name>`. */
  modules?: Record<string, string>
  /** Slots that use the shared generic page instead of a page of the suite. */
  slots?: Partial<Record<SuiteSlot, 'generic'>>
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
