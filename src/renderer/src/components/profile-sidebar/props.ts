import type { AppId, CustomLink, Profile } from '../../../../shared/types'

export interface RecentWorkspace {
  profileId: string
  appId: string
  teamId: string
  label: string
  at: string
}

export interface ProfileSidebarProps {
  profiles: Profile[]
  activeProfileId: string | null
  activeAppId: AppId | null
  selectedTeamId: string | null
  syncingProfileId: string | null
  email: string
  onEmailChange: (value: string) => void
  googleBusy: boolean
  statusLine: string
  unreadCounts: Record<string, number>
  recentWorkspaces: RecentWorkspace[]
  onAddGoogle: () => void
  onCancelGoogle: () => void
  onToggleSidebar: () => void
  onSelect: (profileId: string) => void
  onSelectApp: (profileId: string, appId: AppId) => void
  onDelete: (profileId: string) => void
  onRename: (profileId: string, name: string) => void
  onToggleMute: (profileId: string, muted: boolean) => void
  onReorder: (orderedIds: string[]) => void
  onOpenInSplit: (profileId: string, appId: AppId) => void
  onOpenWorkspace: (profileId: string, appId: AppId, teamId: string) => void
  onSyncWorkspaces: (profileId: string, appId: AppId) => void
  onPinFromAvailable: (profileId: string, appId: AppId, teamId: string) => void
  onUnpin: (profileId: string, appId: AppId, teamId: string) => void
  onDismissError: () => void
  /** Open the platform settings panel for a given profile + app. */
  onPlatformSettings?: (profileId: string, appId: AppId) => void
  /** Open the "+ Add" page for adding platforms / custom links. */
  onAddPlatform: () => void
  /** Open the wizard to create a new workspace project */
  onNewProject?: () => void
  /** Open the modal to create a new profile */
  onNewProfile?: () => void
  /** Trigger the Observer action/mode */
  onObserver?: () => void
  /** Open the Accounts & Workspaces management hub / Global settings. */
  onOpenAccountsSettings?: () => void
  /** Open the Profiles & Accounts management hub */
  onOpenProfilesHub?: () => void
  /** Active custom link ID if one is currently opened in embed */
  activeCustomLinkId?: string | null
  /** Select and view a custom link */
  onSelectCustomLink?: (profileId: string, link: CustomLink) => void
  /** Optional slot rendered after the Recents strip (dashboard entry point). */
  dashboardSlot?: React.ReactNode
  /** Customization settings for the sidebar */
  sidebarLook?: 'minimal' | 'ancient' | 'new-cosmic' | 'basic'
  showLookSwitcher?: boolean
  showRecentSection?: boolean
  showGoogleEmailInputInSidebar?: boolean
  showObserverViewHeader?: boolean
  baseAppLayout?: 'none' | 'standard' | 'extended' | 'full' | 'focus'
  showSidebarItemActions?: boolean
  showSidebarProfileHideButton?: boolean
  showSidebarProfileNavButton?: boolean
  showSidebarDashboardNavButton?: boolean
  showCosmicProfileNavButtons?: boolean
  sidebarButtons?: {
    addWebsite?: boolean
    newProject?: boolean
    newProfile?: boolean
    observer?: boolean
    profilesHub?: boolean
  }
  onLookChange?: (look: 'minimal' | 'ancient' | 'new-cosmic' | 'basic') => void
  onToast?: (message: string) => void
}
