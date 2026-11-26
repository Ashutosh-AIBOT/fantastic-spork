import { BASE_CARD_LEVELS, type CardLevelId } from '../../../../../shared/card-levels'
import type { LevelDropdownCard, LevelDropdownSection } from './LevelDropdown'

export type WorldKind = 'earth' | 'void-plans'

export const CARD_LEVEL_ORDER: ReadonlyArray<CardLevelId> = [
  'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L11', 'L12'
]

export type LevelSelectionMap = Partial<Record<CardLevelId, string | null>>

export interface LevelEntityNode {
  id: string
  title: string
  icon: string
  subtitle?: string
  parentId?: string | null
  world?: WorldKind | 'both'
}

export type LevelNodesByLevel = Partial<Record<CardLevelId, ReadonlyArray<LevelEntityNode>>>

export interface LevelDropdownSpec {
  level: CardLevelId
  card: LevelDropdownCard
  sections: LevelDropdownSection[]
  selectedChildId: string | null
  childLevel: CardLevelId | null
}

/**
 * Sets `level` to `id` and clears every downstream level strictly below it.
 * Passing `null` clears `level` and all levels below it.
 */
export function selectAtLevel(
  selected: LevelSelectionMap,
  level: CardLevelId,
  id: string | null
): LevelSelectionMap {
  const idx = CARD_LEVEL_ORDER.indexOf(level)
  const next: LevelSelectionMap = {}
  for (let i = 0; i < idx; i++) {
    const k = CARD_LEVEL_ORDER[i]!
    if (selected[k]) next[k] = selected[k]
  }
  if (id) next[level] = id
  return next
}

/**
 * Picks a child inside `parentLevel`'s dropdown: sets `BASE_CARD_LEVELS[parentLevel].childLevel`
 * to `childId` and clears every level below that child level.
 */
export function pickChildForLevel(
  selected: LevelSelectionMap,
  parentLevel: CardLevelId,
  childId: string
): LevelSelectionMap {
  const childLevel = BASE_CARD_LEVELS[parentLevel].childLevel
  if (!childLevel) return selected
  return selectAtLevel(selected, childLevel, childId)
}

/**
 * Returns the ordered visible dropdown levels from L1 up to the last selected level
 * (whose dropdown lists candidates for the first unselected level).
 */
export function visibleDropdownLevels(selected: LevelSelectionMap): CardLevelId[] {
  const visible: CardLevelId[] = ['L1']
  for (let i = 0; i < CARD_LEVEL_ORDER.length - 1; i++) {
    const nextLevel = CARD_LEVEL_ORDER[i + 1]!
    if (!selected[nextLevel]) break
    visible.push(nextLevel)
  }
  return visible
}

function matchesWorld(node: LevelEntityNode, world: WorldKind): boolean {
  return !node.world || node.world === 'both' || node.world === world
}

function resolveCardForLevel(
  level: CardLevelId,
  selectedId: string | null | undefined,
  nodes: ReadonlyArray<LevelEntityNode>,
  world: WorldKind
): LevelDropdownCard {
  const base = BASE_CARD_LEVELS[level]
  const found = (selectedId ? nodes.find((n) => n.id === selectedId) : undefined)
    ?? (level === 'L1' ? nodes.find((n) => matchesWorld(n, world)) : undefined)
  if (found) {
    return {
      id: found.id,
      title: found.title,
      icon: found.icon,
      subtitle: found.subtitle,
      active: true
    }
  }
  return {
    id: selectedId ?? base.level.toLowerCase(),
    title: base.title,
    icon: base.icon,
    active: Boolean(selectedId || level === 'L1')
  }
}

/**
 * Builds the step-by-step L1 -> L12 dropdown models for a given world (`earth` or `void-plans`).
 */
export function buildLevelDropdowns({
  world,
  selected,
  nodesByLevel
}: {
  world: WorldKind
  selected: LevelSelectionMap
  nodesByLevel: LevelNodesByLevel
}): LevelDropdownSpec[] {
  const visible = visibleDropdownLevels(selected)
  return visible.map((level) => {
    const levelNodes = nodesByLevel[level] ?? []
    const card = resolveCardForLevel(level, selected[level], levelNodes, world)
    const childLevel = BASE_CARD_LEVELS[level].childLevel
    if (!childLevel) {
      return {
        level,
        card,
        sections: [],
        selectedChildId: null,
        childLevel: null
      }
    }
    const childBase = BASE_CARD_LEVELS[childLevel]
    const rawChildren = (nodesByLevel[childLevel] ?? []).filter((node) => {
      if (!matchesWorld(node, world)) return false
      if (node.parentId != null && node.parentId !== card.id) return false
      return true
    })
    const sections: LevelDropdownSection[] = [
      {
        title: `${childBase.title} (${childLevel})`,
        items: rawChildren.map((c) => ({
          id: c.id,
          title: c.title,
          icon: c.icon,
          subtitle: c.subtitle
        })),
        emptyText: `No ${childBase.title.toLowerCase()} yet.`
      }
    ]
    return {
      level,
      card,
      sections,
      selectedChildId: selected[childLevel] ?? null,
      childLevel
    }
  })
}
