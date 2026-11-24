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

export const rowsForCosmosLevel = (level: CosmosLevel, entityName = 'Milky Way'): readonly CosmosRow[] => {
  if (level === 'void') return VOID_ROWS
  if (level === 'void_instance') return VOID_INSTANCE_ROWS
  if (level === 'galaxy' || level === 'arm' || level === 'system') {
    const group = level === 'galaxy' ? 'Galaxy' : level === 'arm' ? 'Spiral Arm' : 'Star System'
    const icon = level === 'galaxy' ? '🌌' : level === 'arm' ? '🌀' : '⭐'
    return [
      { id: 'overview', group, title: 'Overview', icon: '🧭' },
      { id: 'about', group: 'Info', title: `${entityName} · About`, icon },
      { id: 'health', group: 'Info', title: `${entityName} Health`, icon: '💗' },
      { id: 'xomni', group: `${group} AI`, title: `${entityName} Xomni`, icon: '🤖' }
    ]
  }
  return COSMOS_ROWS
}

export const COSMOS_LEVEL_META: Record<CosmosLevel, { icon: string; label: string; accent: string }> = {
  void: { icon: '◉', label: 'Void Card', accent: '168, 85, 247' },
  void_instance: { icon: '◉', label: 'Void 01 Card', accent: '139, 92, 246' },
  galaxy: { icon: '🌌', label: 'Galaxy Card', accent: '99, 102, 241' },
  arm: { icon: '🌀', label: 'Spiral Arm Card', accent: '6, 182, 212' },
  system: { icon: '☀️', label: 'Star System Card', accent: '245, 158, 11' }
}
