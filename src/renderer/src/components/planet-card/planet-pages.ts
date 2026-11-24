export interface PlanetRow {
  id: string
  group: string
  title: string
  icon: string
}

export const PLANET_ROWS: readonly PlanetRow[] = [
  { id: 'dashboard', group: 'Planet', title: 'Earth Dashboard', icon: '📊' },
  { id: 'growth', group: 'Planet', title: 'Earth Growth', icon: '📈' },
  { id: 'about', group: 'Planet', title: 'About Earth', icon: 'ℹ️' },
  { id: 'xomni', group: 'Smart AI', title: 'Earth Intelligence Xomni', icon: '🤖' },
  { id: 'identities', group: 'Earthly Being', title: 'All Identities & Cards', icon: '👥' }
]
