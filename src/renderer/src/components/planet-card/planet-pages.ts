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

export function rowsForCelestial(name: string, kind = 'planet'): readonly PlanetRow[] {
  const groupLabel = kind === 'star' ? 'Star' : kind === 'moon' ? 'Moon' : 'Planet'
  const icon = kind === 'star' ? '☀️' : kind === 'moon' ? '🌙' : '🪐'
  return [
    { id: 'dashboard', group: groupLabel, title: `${name} Dashboard`, icon: '📊' },
    { id: 'growth', group: groupLabel, title: `${name} Growth`, icon: '📈' },
    { id: 'about', group: groupLabel, title: `About ${name}`, icon },
    { id: 'xomni', group: 'Smart AI', title: `${name} Intelligence Xomni`, icon: '🤖' },
    { id: 'identities', group: 'Earthly Being', title: 'All Identities & Cards', icon: '👥' }
  ]
}
