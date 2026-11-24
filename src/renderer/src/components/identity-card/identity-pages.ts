export interface IdentityRow {
  id: string
  group: string
  title: string
  icon: string
}

export const IDENTITY_BASE_ROWS: readonly IdentityRow[] = [
  { id: 'overview', group: 'Identity', title: 'Identity Overview', icon: '🪐' },
  { id: 'home', group: 'Identity', title: 'Profile Home', icon: '🏡' },
  { id: 'workspaces', group: 'Working Spaces', title: 'All Working Spaces', icon: '🏙️' },
  { id: 'companies', group: 'Companies', title: 'User Companies', icon: '🏢' },
  { id: 'xomni', group: 'Smart AI', title: 'Observer Xomni', icon: '🤖' }
]
