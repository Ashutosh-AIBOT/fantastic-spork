import type { ActivityPathSegment } from './card-activity'
import { BASE_CARD_LEVELS, type CardLevelId } from './card-levels'

/**
 * Card isolation (P12). Every card is identified by its hierarchy path, root first, the card itself last
 * (the same `path` every activity event carries). A card may read itself and everything below it.
 * It never reads a sibling, and never reads a parent: above itself it only knows the names in its own path.
 */
export type CardPath = readonly Pick<ActivityPathSegment, 'level' | 'id'>[]

/** The card a path ends at. */
export const cardOf = (path: CardPath): Pick<ActivityPathSegment, 'level' | 'id'> | null => path[path.length - 1] ?? null

/** True when `target` is the viewer card itself or one of its descendants. */
export function isInScope(viewer: CardPath, target: CardPath): boolean {
  const me = cardOf(viewer)
  if (!me || target.length < viewer.length) return false
  // Same chain from the root down to the viewer: a sibling with the same id elsewhere does not count.
  for (let i = 0; i < viewer.length; i++) if (viewer[i]!.id !== target[i]!.id) return false
  return true
}

/** The read rule used by every cross-card read (logs, chats, schedules, approvals, keys, agent tools). */
export const canRead = isInScope

/** Keeps only the items whose path is in the viewer's scope. */
export function inScope<T>(viewer: CardPath, items: readonly T[], pathOf: (t: T) => CardPath | undefined): T[] {
  return items.filter((t) => { const p = pathOf(t); return Boolean(p && isInScope(viewer, p)) })
}

/** What each level lists under OUR SCOPE (its children) and what an agent connected to it may reach. */
export const SCOPE_TABLE: Readonly<Record<CardLevelId, { card: string; children: string | null; agentScope: string }>> = {
  L1: { card: 'The Void', children: 'Voids', agentScope: 'everything, both worlds' },
  L2: { card: 'Void Instance', children: 'Galaxies', agentScope: 'one void' },
  L3: { card: 'Galaxy', children: 'Spiral arms', agentScope: 'one galaxy' },
  L4: { card: 'Spiral Arm', children: 'Star systems', agentScope: 'one arm' },
  L5: { card: 'Star System', children: 'Celestial bodies', agentScope: 'one system' },
  L6: { card: 'Celestial Body', children: 'Places', agentScope: 'one body' },
  L7: { card: 'Observatory Place', children: 'People', agentScope: 'one place' },
  L8: { card: 'Identity', children: 'Workspaces / companies', agentScope: 'one person' },
  L9: { card: 'Workspace / Company', children: 'Profiles / accounts', agentScope: 'one workspace' },
  L10: { card: 'Profile / Account', children: 'Profile Home', agentScope: 'one profile' },
  L11: { card: 'Profile Home', children: 'Individual profile cards', agentScope: 'one Profile Home and its project cards' },
  L12: { card: 'Project Card', children: null, agentScope: 'that card only' }
}

/** The sidebar order every card follows (Profile Home is the reference). L12 keeps its own layout plus LOGS. */
export type SidebarGroupId = 'start' | 'smart-ai' | 'our-scope' | 'level-extras' | 'logs' | 'project'
export function sidebarOrderFor(level: CardLevelId): readonly SidebarGroupId[] {
  return level === 'L12' ? ['project', 'logs'] : ['start', 'smart-ai', 'our-scope', 'level-extras', 'logs']
}

/** The rows every L1–L11 card has in START, in order (pages a level adds come after About). */
export const COMMON_START_ROWS = ['dashboard', 'about', 'permissions', 'schedules'] as const

/** The child level of a level, from its base card (null for L12). */
export const childLevelOf = (level: CardLevelId): CardLevelId | null => BASE_CARD_LEVELS[level].childLevel
