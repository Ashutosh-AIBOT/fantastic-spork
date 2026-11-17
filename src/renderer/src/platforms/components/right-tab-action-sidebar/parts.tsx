
export interface RightTabActionSidebarProps {
  open: boolean
  onClose: () => void
  onToggleOpen?: () => void
  currentUrl?: string
  activeTabTitle?: string
  platformControl?: {
    platform: string
    label: string; hint?: string
    onClick: () => void
  } | null
  onReauthenticate?: () => void
  companyName?: string | null
  profileName?: string | null
  projectName?: string | null
  projectClient?: string | null
  projectDescription?: string | null
  platform?: string | null
  connectionStatus?: string | null
  cardType?: string | null
  initialWidth?: number
  onWidthChange?: (width: number) => void

  // Agent & Split View integration
  agentName?: string | null
  agentModel?: string | null
  agentWriteEnabled?: boolean
  isSplitMode?: boolean
  onToggleSplitView?: () => void
  defaultView?: 'tab' | 'agent'
  isDashboard?: boolean
  onOpenDashboardSettings?: () => void
  onOpenDashboardEdit?: () => void
  onOpenProjectSettings?: () => void
  onOpenAgentPrompt?: () => void
  onOpenAgentWorking?: () => void
  onOpenProjectObservability?: () => void
  onOpenProjectCardLogs?: () => void
  onOpenTabObservability?: (initialTab?: 'apis' | 'storage' | 'security', scope?: 'tab' | 'project') => void
}
