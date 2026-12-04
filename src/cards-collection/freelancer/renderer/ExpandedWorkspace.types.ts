import type { BaseAppLayoutKey } from '../../../shared/base-app-presets'
import type { DashboardProject, DashboardProjectSnapshot } from '../../../shared/dashboard-contract'
import type { CardHeadFlag } from './CardHead'
import type { CardSummary, CardView } from './card-view'
import type { DetailKey } from './guide-model'
import type { WorkspaceEntryTab } from './workspace-nav'

export interface ExpandedWorkspaceProps {
  view: CardView
  summary: CardSummary
  project: DashboardProject
  snapshot: DashboardProjectSnapshot
  profileName?: string | null
  syncing: boolean
  onSync: () => void
  onScrape?: () => void
  scraping?: boolean
  onLogs?: () => void
  onSettings: () => void
  onEdit: () => void
  onRemove: () => void
  onToggle: () => void
  pinned?: boolean
  onTogglePin?: () => void
  /** Force a starting view (card-header gear opens Settings). */
  initialTab?: WorkspaceEntryTab
  /** Force a starting guide section (compact chip deep-link). */
  initialGuideSection?: number
  /** Force a starting detail (compact chip deep-link). */
  initialDetailKey?: DetailKey
  baseAppLayout?: BaseAppLayoutKey
}

export const STATUS_FLAGS: Record<string, CardHeadFlag> = {
  'on-track': { label: 'On track', tone: 'success' },
  'at-risk': { label: 'At risk', tone: 'warn' },
  blocked: { label: 'Blocked', tone: 'danger' },
  'waiting-on-client': { label: 'Waiting on client', tone: 'warn' }
}
