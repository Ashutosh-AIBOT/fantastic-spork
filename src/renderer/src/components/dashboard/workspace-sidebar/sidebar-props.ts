import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import type { CardView } from '../card-view'
import { type BaseAppLayoutKey } from '../../../../../shared/base-app-presets'
import { type ConnectorChannelLists, type ConnectorKey, type InfoGroupKey, type OpenGroup, type SectionKey, type SelectionId, type WorkspaceNavState } from '../workspace-nav'


export interface WorkspaceSidebarProps {
  projectId?: string
  sources?: DashboardProject['sources']
  view: CardView
  nav: WorkspaceNavState
  channels: ConnectorChannelLists
  onOpenGroup: (group: OpenGroup) => void
  onSelect: (selection: SelectionId) => void
  onToggleSection: (key: SectionKey) => void
  onToggleInfoGroup: (key: InfoGroupKey) => void
  onToggleConnector: (key: ConnectorKey) => void
  onToggleCollapse: () => void
  onResize: (width: number) => void
  onOpenAdd?: () => void
  sidebarLook?: 'minimal' | 'ancient' | 'new-cosmic' | 'basic'
  baseAppLayout?: BaseAppLayoutKey
}
