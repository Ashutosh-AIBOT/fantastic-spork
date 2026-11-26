import type { AgentScope } from './contracts/collections'

/** Fixed 12-layer hierarchy from L1 (The Void) down to L12 (Project Card). */
export type CardLevelId =
  | 'L1'
  | 'L2'
  | 'L3'
  | 'L4'
  | 'L5'
  | 'L6'
  | 'L7'
  | 'L8'
  | 'L9'
  | 'L10'
  | 'L11'
  | 'L12'

export const CARD_LEVEL_IDS: readonly CardLevelId[] = [
  'L1', 'L2', 'L3', 'L4', 'L5', 'L6',
  'L7', 'L8', 'L9', 'L10', 'L11', 'L12'
]

export type BaseCardTabId = 'overview' | 'about' | 'dashboard' | 'xomni' | 'exit'

export interface BaseCardTab {
  id: BaseCardTabId
  label: string
  icon: string
}

/** Standard tabs inherited by every card created from an L1–L12 base reference card. */
export const DEFAULT_LEVEL_TABS: readonly BaseCardTab[] = [
  { id: 'overview', label: 'Overview', icon: '🧭' },
  { id: 'about', label: 'About', icon: '📖' },
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'xomni', label: 'AI / Xomni', icon: '🤖' },
  { id: 'exit', label: 'Exit', icon: '↩️' }
]

export type L6CelestialKind = 'planet' | 'star' | 'moon' | 'celestial'

export interface BaseCardBlueprint {
  level: CardLevelId
  order: number
  name: CardLevelId
  title: string
  icon: string
  accent: string
  description: string
  /** Base reference cards are system blueprints and are never used directly as live entities. */
  isSystemBase: true
  singleton?: boolean
  childLevel: CardLevelId | null
  agentScope: AgentScope
  defaultTabs: readonly BaseCardTab[]
  allowedKinds?: readonly string[]
}

/** The 12 dedicated Base Reference Cards (L1–L12). Every live card inherits from its level's blueprint. */
export const BASE_CARD_LEVELS: Record<CardLevelId, BaseCardBlueprint> = {
  L1: {
    level: 'L1',
    order: 1,
    name: 'L1',
    title: 'The Void',
    icon: '◉',
    accent: '168, 85, 247',
    description: 'Root cosmic void containing all Void instances (singleton base).',
    isSystemBase: true,
    singleton: true,
    childLevel: 'L2',
    agentScope: 'planet',
    defaultTabs: DEFAULT_LEVEL_TABS
  },
  L2: {
    level: 'L2',
    order: 2,
    name: 'L2',
    title: 'Void Instance',
    icon: '◉',
    accent: '139, 92, 246',
    description: 'Universe / Void instance (e.g. Void 01, Void 02) containing Galaxies.',
    isSystemBase: true,
    childLevel: 'L3',
    agentScope: 'planet',
    defaultTabs: DEFAULT_LEVEL_TABS
  },
  L3: {
    level: 'L3',
    order: 3,
    name: 'L3',
    title: 'Galaxy',
    icon: '🌌',
    accent: '99, 102, 241',
    description: 'Galaxy layer (e.g. Milky Way, Andromeda) containing Spiral Arms.',
    isSystemBase: true,
    childLevel: 'L4',
    agentScope: 'planet',
    defaultTabs: DEFAULT_LEVEL_TABS
  },
  L4: {
    level: 'L4',
    order: 4,
    name: 'L4',
    title: 'Spiral Arm',
    icon: '🌀',
    accent: '6, 182, 212',
    description: 'Spiral arm / galactic region (e.g. Orion Spur) containing Star Systems.',
    isSystemBase: true,
    childLevel: 'L5',
    agentScope: 'planet',
    defaultTabs: DEFAULT_LEVEL_TABS
  },
  L5: {
    level: 'L5',
    order: 5,
    name: 'L5',
    title: 'Star System',
    icon: '☀️',
    accent: '245, 158, 11',
    description: 'Star system (e.g. Solar System) containing Planets, Stars, and Moons at L6.',
    isSystemBase: true,
    childLevel: 'L6',
    agentScope: 'planet',
    defaultTabs: DEFAULT_LEVEL_TABS
  },
  L6: {
    level: 'L6',
    order: 6,
    name: 'L6',
    title: 'Celestial Body',
    icon: '🪐',
    accent: '16, 185, 129',
    description: 'Planets (Earth, Mars/Mangal), Stars (Sun), and Moons (Moon) under an L5 Star System.',
    isSystemBase: true,
    childLevel: 'L7',
    agentScope: 'planet',
    defaultTabs: DEFAULT_LEVEL_TABS,
    allowedKinds: ['planet', 'star', 'moon', 'celestial']
  },
  L7: {
    level: 'L7',
    order: 7,
    name: 'L7',
    title: 'Observatory Place',
    icon: '🔭',
    accent: '59, 130, 246',
    description: 'Place on a celestial body (Earthly Being, Voids Plans, WorldEScrapers, XomniSystem, etc.).',
    isSystemBase: true,
    childLevel: 'L8',
    agentScope: 'planet',
    defaultTabs: DEFAULT_LEVEL_TABS
  },
  L8: {
    level: 'L8',
    order: 8,
    name: 'L8',
    title: 'Identity',
    icon: '👤',
    accent: '139, 92, 246',
    description: 'Person / Being identity living in an L7 Place (Earthly Being or Void Plans).',
    isSystemBase: true,
    childLevel: 'L9',
    agentScope: 'workspace',
    defaultTabs: DEFAULT_LEVEL_TABS
  },
  L9: {
    level: 'L9',
    order: 9,
    name: 'L9',
    title: 'Workspace / Company',
    icon: '🏢',
    accent: '14, 165, 233',
    description: 'Working space or User Company owned by an L8 Identity.',
    isSystemBase: true,
    childLevel: 'L10',
    agentScope: 'workspace',
    defaultTabs: DEFAULT_LEVEL_TABS
  },
  L10: {
    level: 'L10',
    order: 10,
    name: 'L10',
    title: 'Profile / Account',
    icon: '🙂',
    accent: '236, 72, 153',
    description: 'Browser & work profile inside an L9 Workspace.',
    isSystemBase: true,
    childLevel: 'L11',
    agentScope: 'profile',
    defaultTabs: DEFAULT_LEVEL_TABS
  },
  L11: {
    level: 'L11',
    order: 11,
    name: 'L11',
    title: 'Profile Home',
    icon: '🏠',
    accent: '34, 197, 94',
    description: 'Dedicated Profile Home hub (Goal, Stages, Ways to earn, Smart AI) under an L10 Profile.',
    isSystemBase: true,
    childLevel: 'L12',
    agentScope: 'profile',
    defaultTabs: DEFAULT_LEVEL_TABS
  },
  L12: {
    level: 'L12',
    order: 12,
    name: 'L12',
    title: 'Project Card',
    icon: '📁',
    accent: '249, 115, 22',
    description: 'Leaf execution Project Card under an L10 Profile / L11 Profile Home.',
    isSystemBase: true,
    childLevel: null,
    agentScope: 'card',
    defaultTabs: DEFAULT_LEVEL_TABS
  }
}

export interface InheritedCardEntity {
  id: string
  level: CardLevelId
  inheritsFrom: CardLevelId
  name: string
  icon: string
  parentId: string | null
  kind?: string
  note?: string
  tabs: BaseCardTab[]
  customFields: Record<string, string>
  createdAt: string
}

export interface CreateFromLevelInput {
  id?: string
  name: string
  icon?: string
  parentId?: string | null
  kind?: string
  note?: string
  customFields?: Record<string, string>
}

export function isValidCardLevel(level: string): level is CardLevelId {
  return (CARD_LEVEL_IDS as readonly string[]).includes(level)
}

const slugify = (s: string): string =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'

const KIND_ICONS: Record<string, string> = {
  planet: '🪐',
  star: '☀️',
  moon: '🌙',
  celestial: '✨'
}

/** Creates a live card entity inheriting the base reference card for `level` (L1–L12). */
export function createFromLevelBase(level: CardLevelId, input: CreateFromLevelInput): InheritedCardEntity {
  const blueprint = BASE_CARD_LEVELS[level]
  const cleanName = String(input.name ?? '').replace(/\s+/g, ' ').trim()
  if (!cleanName) {
    throw new Error(`Cannot create ${level} card without a name.`)
  }
  const lower = cleanName.toLowerCase()
  const inferred = level === 'L6' ? (lower === 'sun' ? 'star' : lower === 'moon' ? 'moon' : 'planet') : undefined
  const kind = input.kind?.trim() || inferred
  if (kind && level !== 'L6' && blueprint.allowedKinds && !blueprint.allowedKinds.includes(kind)) {
    throw new Error(`Kind "${kind}" is not valid for ${level} (${blueprint.title}).`)
  }
  const fallbackIcon = (kind && KIND_ICONS[kind]) || (level === 'L6' && kind ? KIND_ICONS.celestial : blueprint.icon)
  const id = input.id?.trim() || `${level.toLowerCase()}-${slugify(cleanName)}-${Date.now().toString(36)}`
  const customFields: Record<string, string> = {}
  if (input.customFields) {
    for (const [k, v] of Object.entries(input.customFields)) {
      const key = k.trim()
      if (key) customFields[key] = String(v ?? '').trim()
    }
  }
  return {
    id,
    level,
    inheritsFrom: blueprint.level,
    name: cleanName,
    icon: input.icon?.trim() || fallbackIcon,
    parentId: input.parentId ?? null,
    ...(kind ? { kind } : {}),
    ...(input.note?.trim() ? { note: input.note.trim() } : {}),
    tabs: blueprint.defaultTabs.map((t) => ({ ...t })),
    customFields,
    createdAt: new Date().toISOString()
  }
}
