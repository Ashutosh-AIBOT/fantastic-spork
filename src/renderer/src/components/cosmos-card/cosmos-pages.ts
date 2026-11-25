import type { CardLevelId } from '../../../../shared/card-levels'
import type { CosmosLevel } from '../../lib/special-card-ui'

export interface CosmosRow {
  id: string
  group: string
  title: string
  icon: string
}

export const COSMOS_ROWS: readonly CosmosRow[] = [
  { id: 'overview', group: 'Cosmos', title: 'Overview', icon: '🧭' },
  { id: 'details', group: 'Cosmos', title: 'Facts & Structure', icon: 'ℹ️' },
  { id: 'xomni', group: 'Smart AI', title: 'Cosmos Xomni', icon: '🤖' }
]

export const VOID_ROWS: readonly CosmosRow[] = [
  { id: 'overview', group: 'The Void', title: 'Overview', icon: '🧭' },
  { id: 'about', group: 'Info', title: 'About', icon: '📖' },
  { id: 'details', group: 'Info', title: 'Info', icon: 'ℹ️' },
  { id: 'xomni', group: 'Void AI', title: 'Void AI', icon: '🤖' }
]

export const VOID_INSTANCE_ROWS: readonly CosmosRow[] = [
  { id: 'overview', group: 'Void 01', title: 'Overview', icon: '🧭' },
  { id: 'about', group: 'Info', title: 'Cosmos · Universe · About', icon: '🌌' },
  { id: 'health', group: 'Info', title: 'Universe Health', icon: '💗' },
  { id: 'xomni', group: 'Void 01 AI', title: 'Void 01 Xomni', icon: '🤖' }
]

export const rowsForCosmosLevel = (level: CosmosLevel, entityName?: string): readonly CosmosRow[] => {
  if (level === 'void') return VOID_ROWS
  if (level === 'void_instance') {
    const name = entityName || 'Void 01'
    if (name === 'Void 01') return VOID_INSTANCE_ROWS
    return [
      { id: 'overview', group: name, title: 'Overview', icon: '🧭' },
      { id: 'about', group: 'Info', title: `${name} · About`, icon: '🌌' },
      { id: 'health', group: 'Info', title: `${name} Health`, icon: '💗' },
      { id: 'xomni', group: `${name} AI`, title: `${name} Xomni`, icon: '🤖' }
    ]
  }
  if (level === 'galaxy' || level === 'arm' || level === 'system') {
    const name = entityName || (level === 'galaxy' ? 'Galaxy' : level === 'arm' ? 'Spiral Arm' : 'Star System')
    const group = level === 'galaxy' ? 'Galaxy' : level === 'arm' ? 'Spiral Arm' : 'Star System'
    const icon = level === 'galaxy' ? '🌌' : level === 'arm' ? '🌀' : '⭐'
    return [
      { id: 'overview', group, title: 'Overview', icon: '🧭' },
      { id: 'about', group: 'Info', title: `${name} · About`, icon },
      { id: 'health', group: 'Info', title: `${name} Health`, icon: '💗' },
      { id: 'xomni', group: `${group} AI`, title: `${name} Xomni`, icon: '🤖' }
    ]
  }
  return COSMOS_ROWS
}

export const COSMOS_LEVEL_META: Record<CosmosLevel, { cardLevel: CardLevelId; icon: string; label: string; accent: string }> = {
  void: { cardLevel: 'L1', icon: '◉', label: 'The Void Card', accent: '168, 85, 247' },
  void_instance: { cardLevel: 'L2', icon: '◉', label: 'Void Card', accent: '139, 92, 246' },
  galaxy: { cardLevel: 'L3', icon: '🌌', label: 'Galaxy Card', accent: '99, 102, 241' },
  arm: { cardLevel: 'L4', icon: '🌀', label: 'Spiral Arm Card', accent: '6, 182, 212' },
  system: { cardLevel: 'L5', icon: '☀️', label: 'Star System Card', accent: '245, 158, 11' }
}
