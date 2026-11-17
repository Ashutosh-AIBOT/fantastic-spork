import React from 'react'
import type { Company } from '../../../../../shared/company-contract'
import type { Profile } from '../../../../../shared/types'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import { type SplitViewMode } from '../../../hooks/useDashboard'

export function SplitModeIcon({ mode }: { mode: 'normal' | 'split' | 'agent' }): React.JSX.Element {
  if (mode === 'split') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" style={{ flexShrink: 0 }}>
        <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" />
        <line x1="8" y1="2" x2="8" y2="14" stroke="currentColor" strokeDasharray="1 1" />
        <circle cx="11" cy="8" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    )
  }
  if (mode === 'agent') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" style={{ flexShrink: 0 }}>
        <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" />
        <rect x="8" y="3" width="5" height="10" rx="1" fill="currentColor" stroke="none" opacity="0.85" />
      </svg>
    )
  }
  // 'normal'
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" style={{ flexShrink: 0 }}>
      <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" />
      <rect x="3" y="3" width="5" height="10" rx="1" fill="currentColor" stroke="none" opacity="0.85" />
    </svg>
  )
}

export interface BrowserTab {
  id: string
  title: string
  url: string
}

export interface ProjectCardTabItem {
  id: string
  title: string
  icon: string
  isActive?: boolean
  onClick: () => void
}

export interface OmniboxBarProps {
  currentUrl: string
  activeCompany: Company | null
  companies: Company[]
  activeProfile: Profile | null
  profiles: Profile[]
  tabs?: BrowserTab[]
  activeTabId?: string
  activeProjectName?: string | null
  activeProjectId?: string | null
  allProjects?: DashboardProject[]
  onSelectProject?: (projectId: string) => void
  cardTabs?: ProjectCardTabItem[]
  cardSettingsTab?: ProjectCardTabItem | null
  showAddWebsiteToCard?: boolean
  activeMode?: 'card' | 'browser'
  sidebarCollapsed?: boolean
  onToggleSidebar?: () => void
  onAddWebsiteToCard?: () => void
  onSelectTab?: (id: string) => void
  onCloseTab?: (id: string) => void
  onNewTab?: () => void
  onNavigate: (url: string) => void
  onGoBack: () => void
  onGoForward: () => void
  onReload: () => void
  onSelectCompany: (company: Company) => void
  onCreateCompany: (name: string) => Promise<void>
  onSelectProfile: (profile: Profile | null) => void
  onToggleRightSidebar?: () => void
  rightSidebarOpen?: boolean
  onToggleFullScreen: () => void
  onOpenObservability: () => void
  onOpenAddProfile?: () => void
  onOpenSettings?: () => void
  isFullScreen?: boolean
  sidebarLook?: 'minimal' | 'ancient' | 'new-cosmic' | 'basic'
  showLookSwitcher?: boolean
  onSelectLook?: (look: 'minimal' | 'ancient' | 'new-cosmic' | 'basic') => void
  sidebarButtons?: {
    addWebsite?: boolean
    newProject?: boolean
    newProfile?: boolean
    observer?: boolean
    profilesHub?: boolean
  }
  pinnedProjects?: DashboardProject[]
  onSelectPinnedProject?: (projectId: string) => void
  onAddPlatform?: () => void
  onNewProject?: () => void
  onObserver?: () => void
  onOpenProfilesHub?: () => void
  showProjectCards?: boolean
  onRenameProject?: (projectId: string, newName: string) => Promise<void>
  splitMode?: SplitViewMode
  onCycleSplitMode?: () => void
  splitAvailable?: boolean
  isSocialChat?: boolean
}
