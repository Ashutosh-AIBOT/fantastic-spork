export interface WorkspaceRow {
  id: string
  group: string
  title: string
  icon: string
}

export const WORKSPACE_BASE_ROWS: readonly WorkspaceRow[] = [
  { id: 'overview', group: 'Workspace', title: 'Workspace Overview', icon: '🗂️' },
  { id: 'xomni', group: 'Smart AI', title: 'Xomni = Observer', icon: '🪐' }
]
