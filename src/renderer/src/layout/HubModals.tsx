import React from 'react'
import type { DashboardProject, ProjectSource } from '../../../shared/dashboard-contract'
import type { Company } from '../../../shared/company-contract'
import type { AgentPromptConfig } from '../../../shared/agent-audit-types'
import { UniversalApiMonitorDrawer } from '../components/network/UniversalApiMonitorDrawer'
import { DashboardSettingsHubView } from '../components/hubs/DashboardSettingsHubView'
import { AgentPromptHubModal } from '../components/hubs/AgentPromptHubModal'
import { AgentWorkingHubModal } from '../components/hubs/AgentWorkingHubModal'
import { TabObservabilityHubModal } from '../components/hubs/TabObservabilityHubModal'
import { ProjectSettingsModal } from './ProjectSettingsModal'
import { ControlModalHost } from './ControlModalHost'
import { pickControlProject } from './platform-control'
import { updateCardDashboardRules } from './modal-actions'

export interface HubModalsGroup {
  activeCardProject: DashboardProject | null
  resolvedActiveCardProject: DashboardProject | null
  activeCompany: Company | null
  allProjectsList: DashboardProject[]
  snapshot: any
  controlModalSource: ProjectSource | null
  setControlModalSource: (src: ProjectSource | null) => void
  setToast: (msg: string | null) => void
  apiDrawerState: { isOpen: boolean; tab: 'apis' | 'logs' | 'auth'; partitionKey?: string }
  setApiDrawerState: React.Dispatch<React.SetStateAction<{ isOpen: boolean; tab: 'apis' | 'logs' | 'auth'; partitionKey?: string }>>
  activePartitionKey: string
  showDashboardSettingsHub: boolean
  setShowDashboardSettingsHub: (show: boolean) => void
  showAgentPromptHub: boolean
  setShowAgentPromptHub: (show: boolean) => void
  activeAgentPlatform: string
  activeAgentName: string
  activeProjectAgentSettings: any
  handleSaveAgentPrompt: (cfg: AgentPromptConfig) => Promise<void>
  handleResetAgentPrompt: () => Promise<void>
  showAgentWorkingHub: boolean
  setShowAgentWorkingHub: (show: boolean) => void
  tabObservabilityOpen: boolean
  setTabObservabilityOpen: (open: boolean) => void
  tabObservabilityTab: 'apis' | 'storage' | 'security'
  observabilityScope: 'tab' | 'project'
  activeViewUrl: string
  resolvedActiveTabTitle: string
  activeConnectionStatus: 'connected' | 'reconnecting' | 'dormant' | 'paused'
  activePlatformSource?: ProjectSource | null
  showProjectSettingsModal: boolean
  setShowProjectSettingsModal: (show: boolean) => void
}

/** Control, observability, dashboard settings, agent hubs, and per-project settings modals. */
export function HubModals({ h }: { h: HubModalsGroup }): React.JSX.Element {
  const { activeCardProject, resolvedActiveCardProject, setToast, snapshot } = h
  const projectLabel = activeCardProject?.name || activeCardProject?.teamName || 'Active Project'
  return (
    <>
      <ControlModalHost
        project={pickControlProject(activeCardProject, resolvedActiveCardProject ?? null)}
        source={h.controlModalSource}
        setSource={h.setControlModalSource}
        setToast={setToast}
      />

      <UniversalApiMonitorDrawer
        isOpen={h.apiDrawerState.isOpen}
        partitionKey={h.apiDrawerState.partitionKey || h.activePartitionKey}
        initialTab={h.apiDrawerState.tab}
        onClose={() => h.setApiDrawerState((prev) => ({ ...prev, isOpen: false }))}
      />

      {h.showDashboardSettingsHub ? (
        <DashboardSettingsHubView
          open={true}
          onClose={() => h.setShowDashboardSettingsHub(false)}
          projects={h.allProjectsList}
          activeProject={activeCardProject}
          onToggleCardVisibility={(projectId, hide) =>
            updateCardDashboardRules(snapshot, projectId, (cur) => ({ ...(cur || {}), hideFromDashboard: hide }), hide ? 'Card hidden from dashboard' : 'Card visible on dashboard', setToast)
          }
          onUpdateProjectRules={(projectId, rules) =>
            updateCardDashboardRules(snapshot, projectId, (cur) => ({ ...(cur || {}), ...rules }), 'Dashboard rule updated', setToast)
          }
          onResetProjectRules={(projectId) =>
            updateCardDashboardRules(snapshot, projectId, () => undefined, 'Reset card rules to global defaults', setToast)
          }
        />
      ) : null}

      <AgentPromptHubModal
        open={h.showAgentPromptHub}
        onClose={() => h.setShowAgentPromptHub(false)}
        projectName={projectLabel}
        projectClient={activeCardProject?.clientName}
        platform={h.activeAgentPlatform}
        agentName={h.activeAgentName}
        agentModel="Nemotron 3.5"
        initialSettings={h.activeProjectAgentSettings || undefined}
        onSavePrompt={h.handleSaveAgentPrompt}
        onResetPrompt={h.handleResetAgentPrompt}
      />

      <AgentWorkingHubModal
        open={h.showAgentWorkingHub}
        onClose={() => h.setShowAgentWorkingHub(false)}
        projectName={projectLabel}
        projectClient={activeCardProject?.clientName}
        platform={h.activeAgentPlatform}
        agentName={h.activeAgentName}
        agentModel="Nemotron 3.5"
      />

      {h.tabObservabilityOpen ? (
        <TabObservabilityHubModal
          open={h.tabObservabilityOpen}
          initialTab={h.tabObservabilityTab}
          scope={h.observabilityScope}
          onClose={() => h.setTabObservabilityOpen(false)}
          platform={h.observabilityScope === 'project' ? undefined : h.activeAgentPlatform}
          currentUrl={h.activeViewUrl}
          tabTitle={h.resolvedActiveTabTitle}
          partitionKey={h.activePartitionKey}
          projectName={resolvedActiveCardProject?.name || resolvedActiveCardProject?.teamName || activeCardProject?.name || activeCardProject?.teamName}
          companyName={h.activeCompany?.name}
          connectionStatus={h.activeConnectionStatus}
          scheduleIntervalMinutes={h.activePlatformSource?.scheduleIntervalMinutes ?? 0.5}
          projectSources={resolvedActiveCardProject?.sources || []}
          projectCardId={resolvedActiveCardProject?.id}
        />
      ) : null}

      {h.showProjectSettingsModal && resolvedActiveCardProject ? (
        <ProjectSettingsModal project={resolvedActiveCardProject} onClose={() => h.setShowProjectSettingsModal(false)} />
      ) : null}
    </>
  )
}
