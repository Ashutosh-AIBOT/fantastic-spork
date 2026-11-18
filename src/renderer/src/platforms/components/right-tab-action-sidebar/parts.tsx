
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
    views?: Array<{ id: string; label: string; icon: string; hint?: string; onClick: () => void }>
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
  /** The suite this tab belongs to and whether the card has its power on. Null for tabs that are not a full-control suite. */
  suitePower?: { suiteId: string; suiteName: string; allowed: boolean; projectId?: string } | null
  /** Opens the project settings straight on Add Power. */
  onOpenAddPower?: () => void
  onOpenTabObservability?: (initialTab?: 'apis' | 'storage' | 'security', scope?: 'tab' | 'project') => void
}
