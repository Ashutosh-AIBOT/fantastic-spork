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

export const COSMOS_LEVEL_META: Record<CosmosLevel, { icon: string; label: string; accent: string }> = {
  void: { icon: '◉', label: 'Void Card', accent: '168, 85, 247' },
  void_instance: { icon: '◉', label: 'Void 01 Card', accent: '139, 92, 246' },
  galaxy: { icon: '🌌', label: 'Galaxy Card', accent: '99, 102, 241' },
  arm: { icon: '🌀', label: 'Spiral Arm Card', accent: '6, 182, 212' },
  system: { icon: '☀️', label: 'Star System Card', accent: '245, 158, 11' }
}
