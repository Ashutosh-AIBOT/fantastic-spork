import { useObserverUi } from '../lib/observer-ui'
import React from 'react'
import type { AppSettings } from '../../../shared/ipc-contract'
import type { AppId, Profile } from '../../../shared/types'
import { CommandPalette } from '../components/CommandPalette'
import { LockOverlay } from '../components/LockOverlay'
import { PlatformSettingsPanel } from '../../../cards-collection/freelancer/renderer'
import { AccountsManagementModal } from '../../../cards-collection/freelancer/renderer'
import { DeleteConfirmNoticeModal, type ProfileDeleteTarget } from '../../../cards-collection/freelancer/renderer'
import { UnifiedSettingsModal, type SettingsTabKey } from '../../../cards-collection/freelancer/renderer'
import { NewProfileModal } from '../../../cards-collection/freelancer/renderer'
import type { DashboardProject, ProjectSource } from '../../../shared/dashboard-contract'
import type { Company } from '../../../shared/company-contract'
import { UniversalApiMonitorDrawer } from '../components/network/UniversalApiMonitorDrawer'
import { DashboardSettingsHubView } from '../components/hubs/DashboardSettingsHubView'
import { AgentPromptHubModal } from '../components/hubs/AgentPromptHubModal'
import { AgentWorkingHubModal } from '../components/hubs/AgentWorkingHubModal'
import { TabObservabilityHubModal } from '../components/hubs/TabObservabilityHubModal'
import { ProjectSettingsModal } from './ProjectSettingsModal'
import type { AgentPromptConfig } from '../../../shared/agent-audit-types'
import { ControlModalHost } from './ControlModalHost'
import { WelcomePage } from '../components/welcome'
import { useCreateCardUi } from '../lib/create-card-ui'
import { useDashboardStore } from '../hooks/useDashboard'
import { useProfileStore } from '../hooks/useProfiles'
import { pickControlProject } from './platform-control'
import {
  applyDocumentTheme,
  applySidebarDensity,
  applySidebarWidth
} from '../lib/workspace-theme'
export interface ModalOrchestratorProps {
  activeCardProject: DashboardProject | null
  controlModalSource: ProjectSource | null
  setControlModalSource: (src: ProjectSource | null) => void
  setToast: (msg: string | null) => void
  apiDrawerState: { isOpen: boolean; tab: 'apis' | 'logs' | 'auth'; partitionKey?: string }
  setApiDrawerState: React.Dispatch<React.SetStateAction<{ isOpen: boolean; tab: 'apis' | 'logs' | 'auth'; partitionKey?: string }>>
  activePartitionKey: string
  profiles: Profile[]
  showDashboardSettingsHub: boolean
  setShowDashboardSettingsHub: (show: boolean) => void
  allProjectsList: DashboardProject[]
  snapshot: any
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
  resolvedActiveCardProject: DashboardProject | null
  activeCompany: Company | null
  setActiveCompany?: (c: Company) => void
  loadProfiles?: () => Promise<void>
  activeConnectionStatus: 'connected' | 'reconnecting' | 'dormant' | 'paused'
  activePlatformSource?: ProjectSource | null
  showProjectSettingsModal: boolean
  setShowProjectSettingsModal: (show: boolean) => void
  cmdkOpen: boolean
  setCmdkOpen: (open: boolean) => void
  locked: boolean
  commandPaletteProjects: any[]
  setShowObserverView: (show: boolean) => void
  handleSelectProfile: (id: string | null) => Promise<void>
  handleSidebarSelectApp: (profileId: string, appId: AppId) => void
  handleOpenWorkspace: (profileId: string, appId: AppId, teamId: string) => void
  settings: AppSettings
  setSplitSecondary: (split: { profileId: string; appId: AppId } | null) => void
  unifiedSettingsOpen: boolean
  setUnifiedSettingsOpen: (open: boolean) => void
  unifiedSettingsTab: SettingsTabKey
  setUnifiedSettingsTab: (tab: SettingsTabKey) => void
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>
  deleteProfile: (id: string, deleteCards?: boolean) => Promise<void>
  setAdminAuthenticated: (auth: boolean) => void
  newProfileModalOpen: boolean
  setNewProfileModalOpen: (open: boolean) => void
  initialNewProfileEmail: string | null
  setInitialNewProfileEmail: (email: string | null) => void
  handleCreateAndAuthProfile: (
    displayName: string,
    targetEmail: string,
    mode?: 'under_global' | 'individual' | 'both',
    forceReauth?: boolean
  ) => Promise<void>
  platformSettings: { profileId: string; appId: AppId } | null
  setPlatformSettings: (s: { profileId: string; appId: AppId } | null) => void
  accountsModalOpen: boolean
  setAccountsModalOpen: (open: boolean) => void
  sidebarDeleteTarget: ProfileDeleteTarget | null
  setSidebarDeleteTarget: (t: ProfileDeleteTarget | null) => void
  companies: Company[]
  activeProfileId: string | null
  setCompanies: React.Dispatch<React.SetStateAction<Company[]>>
  handleSelectCustomLink: (profileId: string, link: any) => Promise<void>
  unlocking: boolean
  setUnlocking: (u: boolean) => void
}

export const ModalOrchestrator: React.FC<ModalOrchestratorProps> = ({
  activeCardProject,
  controlModalSource,
  setControlModalSource,
  setToast,
  apiDrawerState,
  setApiDrawerState,
  activePartitionKey,
  profiles,
  showDashboardSettingsHub,
  setShowDashboardSettingsHub,
  allProjectsList,
  snapshot,
  showAgentPromptHub,
  setShowAgentPromptHub,
  activeAgentPlatform,
  activeAgentName,
  activeProjectAgentSettings,
  handleSaveAgentPrompt,
  handleResetAgentPrompt,
  showAgentWorkingHub,
  setShowAgentWorkingHub,
  tabObservabilityOpen,
  setTabObservabilityOpen,
  tabObservabilityTab,
  observabilityScope,
  activeViewUrl,
  resolvedActiveTabTitle,
  resolvedActiveCardProject,
  activeCompany,
  setActiveCompany,
  loadProfiles,
  activeConnectionStatus,
  activePlatformSource,
  showProjectSettingsModal,
  setShowProjectSettingsModal,
  cmdkOpen,
  setCmdkOpen,
  locked,
  commandPaletteProjects,
  setShowObserverView,
  handleSelectProfile,
  handleSidebarSelectApp,
  handleOpenWorkspace,
  settings,
  setSplitSecondary,
  unifiedSettingsOpen,
  setUnifiedSettingsOpen,
  unifiedSettingsTab,
  setUnifiedSettingsTab,
  setSettings,
  deleteProfile,
  setAdminAuthenticated,
  newProfileModalOpen,
  setNewProfileModalOpen,
  initialNewProfileEmail,
  setInitialNewProfileEmail,
  handleCreateAndAuthProfile,
  platformSettings,
  setPlatformSettings,
  accountsModalOpen,
  setAccountsModalOpen,
  sidebarDeleteTarget,
  setSidebarDeleteTarget,
  companies,
  activeProfileId,
  setCompanies,
  handleSelectCustomLink,
  unlocking,
  setUnlocking
}) => {
  return (
    <>
      {/* Centered Platform Control Modal (Channels 4-Tier Matrix, Schedules, Logs) */}
      <ControlModalHost
        project={pickControlProject(activeCardProject, resolvedActiveCardProject ?? null)}
        source={controlModalSource}
        setSource={setControlModalSource}
        setToast={setToast}
      />

      {/* Universal Passive API & Network Monitor Drawer (Ticket 06 & 07) */}
      <UniversalApiMonitorDrawer
        isOpen={apiDrawerState.isOpen}
        partitionKey={apiDrawerState.partitionKey || activePartitionKey}
        initialTab={apiDrawerState.tab}
        onClose={() => setApiDrawerState((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Centered Dashboard Settings & Card Visibility Hub Modal */}
      {showDashboardSettingsHub ? (
        <DashboardSettingsHubView
          open={true}
          onClose={() => setShowDashboardSettingsHub(false)}
          projects={allProjectsList}
          activeProject={activeCardProject}
          onToggleCardVisibility={async (projectId, hide) => {
            const project = snapshot?.projects.find((p: any) => p.project.id === projectId)?.project
            if (!project) return
            await useDashboardStore.getState().upsertProject({
              ...project,
              dashboardRules: {
                ...(project.dashboardRules || {}),
                hideFromDashboard: hide
              }
            })
            await useDashboardStore.getState().loadSnapshot()
            setToast(hide ? 'Card hidden from dashboard' : 'Card visible on dashboard')
          }}
          onUpdateProjectRules={async (projectId, rules) => {
            const project = snapshot?.projects.find((p: any) => p.project.id === projectId)?.project
            if (!project) return
            await useDashboardStore.getState().upsertProject({
              ...project,
              dashboardRules: {
                ...(project.dashboardRules || {}),
                ...rules
              }
            })
            await useDashboardStore.getState().loadSnapshot()
            setToast('Dashboard rule updated')
          }}
          onResetProjectRules={async (projectId) => {
            const project = snapshot?.projects.find((p: any) => p.project.id === projectId)?.project
            if (!project) return
            await useDashboardStore.getState().upsertProject({
              ...project,
              dashboardRules: undefined
            })
            await useDashboardStore.getState().loadSnapshot()
            setToast('Reset card rules to global defaults')
          }}
        />
      ) : null}

      {/* Centered Agent Prompt & Persona Hub Modal */}
      <AgentPromptHubModal
        open={showAgentPromptHub}
        onClose={() => setShowAgentPromptHub(false)}
        projectName={activeCardProject?.name || activeCardProject?.teamName || 'Active Project'}
        projectClient={activeCardProject?.clientName}
        platform={activeAgentPlatform}
        agentName={activeAgentName}
        agentModel="Nemotron 3.5"
        initialSettings={activeProjectAgentSettings || undefined}
        onSavePrompt={handleSaveAgentPrompt}
        onResetPrompt={handleResetAgentPrompt}
      />

      {/* Centered Agent Working & Execution Logs Hub Modal */}
      <AgentWorkingHubModal
        open={showAgentWorkingHub}
        onClose={() => setShowAgentWorkingHub(false)}
        projectName={activeCardProject?.name || activeCardProject?.teamName || 'Active Project'}
        projectClient={activeCardProject?.clientName}
        platform={activeAgentPlatform}
        agentName={activeAgentName}
        agentModel="Nemotron 3.5"
      />

      {/* Centered Tab / Project Observability, APIs & Security Hub Modal */}
      {tabObservabilityOpen && (
        <TabObservabilityHubModal
          open={tabObservabilityOpen}
          initialTab={tabObservabilityTab}
          scope={observabilityScope}
          onClose={() => setTabObservabilityOpen(false)}
          platform={observabilityScope === 'project' ? undefined : activeAgentPlatform}
          currentUrl={activeViewUrl}
          tabTitle={resolvedActiveTabTitle}
          partitionKey={activePartitionKey}
          projectName={resolvedActiveCardProject?.name || resolvedActiveCardProject?.teamName || activeCardProject?.name || activeCardProject?.teamName}
          companyName={activeCompany?.name}
          connectionStatus={activeConnectionStatus}
          scheduleIntervalMinutes={activePlatformSource?.scheduleIntervalMinutes ?? 0.5}
          projectSources={resolvedActiveCardProject?.sources || []}
          projectCardId={resolvedActiveCardProject?.id}
        />
      )}

      {/* One project settings page (same component as the navbar item) */}
      {showProjectSettingsModal && resolvedActiveCardProject && (
        <ProjectSettingsModal project={resolvedActiveCardProject} onClose={() => setShowProjectSettingsModal(false)} />
      )}

      <CommandPalette
        open={cmdkOpen && !locked}
        profiles={profiles}
        projects={commandPaletteProjects}
        onClose={() => setCmdkOpen(false)}
        onSelectProfile={(id) => {
          setShowObserverView(false)
          void handleSelectProfile(id)
        }}
        onSelectApp={(profileId, appId) => {
          setShowObserverView(false)
          handleSidebarSelectApp(profileId, appId)
        }}
        onOpenWorkspace={(profileId, appId, teamId) => {
          setShowObserverView(false)
          handleOpenWorkspace(profileId, appId, teamId)
        }}
        onOpenInSplit={(profileId, appId) => {
          if (!settings.splitViewEnabled) {
            setToast('Enable Split view in Settings first.')
            return
          }
          setShowObserverView(false)
          setSplitSecondary({ profileId, appId })
        }}
        onSelectProject={(projectId) => {
          setShowObserverView(false)
          useDashboardStore.getState().setCosmicNavigation('all', projectId)
          useDashboardStore.getState().openDashboard()
        }}
        onOpenSettings={() => {
          setUnifiedSettingsTab('general')
          setUnifiedSettingsOpen(true)
          void window.api?.logs?.logAction('ui', 'info', 'Opened Settings Hub')
        }}
        onLockApp={() => {
          void window.api.app.lock()
          void window.api?.logs?.logAction('sec', 'info', 'App locked by user command')
        }}
        onSyncAll={() => {
          void useDashboardStore.getState().syncNow()
          setToast('Syncing all project cards…')
          void window.api?.logs?.logAction('sync', 'info', 'Manual sync triggered for all projects')
        }}
        onOpenObserver={() => { useObserverUi.getState().show(); void window.api?.logs?.logAction('nav', 'info', 'Opened Observer (Workspace card Xomni)') }} // Observer = Xomni, inside the Workspace card
      />

      {/* Unified Global Settings Hub: single source of truth for all global configs */}
      <UnifiedSettingsModal
        open={unifiedSettingsOpen && !locked}
        initialTab={unifiedSettingsTab}
        settings={settings}
        onClose={() => {
          setUnifiedSettingsOpen(false)
          void window.api?.logs?.logAction('ui', 'info', 'Closed Settings Hub')
        }}
        onChangeSettings={(patch) => {
          void window.api.app.setSettings(patch).then((s) => {
            setSettings(s)
            applyDocumentTheme(s.theme)
            applySidebarDensity(s.sidebarDensity)
            applySidebarWidth(s.sidebarWidth)
            if (!s.splitViewEnabled) setSplitSecondary(null)
            window.dispatchEvent(new CustomEvent('orbit:settings-changed', { detail: s }))
          })
        }}
        onClearAllProfiles={() => {
          void window.api.profiles.clearAll().then(async () => {
            useProfileStore.setState({
              profiles: [],
              activeProfileId: null,
              activeAppId: null
            })
            const s = await window.api.app.getSettings()
            setSettings(s)
          })
        }}
        onExportProfiles={() => {
          void window.api.profiles.exportMetadata().then((list) => {
            const blob = new Blob([JSON.stringify(list, null, 2)], {
              type: 'application/json'
            })
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = 'cosmic-profiles.json'
            a.click()
          })
        }}
        onImportProfiles={() => {
          const input = document.createElement('input')
          input.type = 'file'
          input.accept = 'application/json,.json'
          input.onchange = () => {
            const file = input.files?.[0]
            if (!file) return
            void file.text().then(async (text) => {
              const parsed = JSON.parse(text) as Profile[]
              const list = await window.api.profiles.importMetadata(parsed)
              useProfileStore.setState({ profiles: list })
              setToast(`Imported — ${list.length} profiles total (sessions still need sign-in).`)
            })
          }
          input.click()
        }}
        onAdminLogout={() => {
          void window.api.app.adminLogout().then(() => {
            setAdminAuthenticated(false)
            void window.api.profiles.setEmbedVisible(false)
          })
        }}
        onAddGoogleAccount={() => {
          setUnifiedSettingsOpen(false)
          setNewProfileModalOpen(true)
        }}
        onDeleteProfile={(id, deleteCards) => {
          void deleteProfile(id, deleteCards).then(async () => {
            const s = await window.api.app.getSettings()
            setSettings(s)
            await useDashboardStore.getState().loadSnapshot()
          })
        }}
        onSelectProfile={(id) => {
          setUnifiedSettingsOpen(false)
          void handleSelectProfile(id)
        }}
        onOpenCustomLink={(pId, link) => {
          setUnifiedSettingsOpen(false)
          void handleSelectCustomLink(pId, link)
        }}
      />

      <NewProfileModal
        open={newProfileModalOpen}
        onClose={() => {
          setNewProfileModalOpen(false)
          setInitialNewProfileEmail(null)
        }}
        onCreate={handleCreateAndAuthProfile}
        initialEmail={initialNewProfileEmail || undefined}
        showScopeSelector
      />

      {platformSettings ? (
        <PlatformSettingsPanel
          open={true}
          profileId={platformSettings.profileId}
          appId={platformSettings.appId}
          onClose={() => setPlatformSettings(null)}
        />
      ) : null}

      {accountsModalOpen ? (
        <AccountsManagementModal
          open={true}
          onClose={() => setAccountsModalOpen(false)}
          onNewProject={() => {
            setAccountsModalOpen(false)
            useDashboardStore.getState().openDashboard()
            useCreateCardUi.getState().open('freelance')
          }}
          onNewProfile={() => {
            setAccountsModalOpen(false)
            setNewProfileModalOpen(true)
          }}
          onSelectProfile={(id) => void handleSelectProfile(id)}
          onOpenCustomLink={(pId, link) => void handleSelectCustomLink(pId, link)}
          onOpenObserver={() => { setAccountsModalOpen(false); useObserverUi.getState().show() }}
          company={activeCompany} companies={companies}
        />
      ) : null}

      <DeleteConfirmNoticeModal
        open={Boolean(sidebarDeleteTarget)}
        onClose={() => setSidebarDeleteTarget(null)}
        target={sidebarDeleteTarget ? { type: 'profile', profile: sidebarDeleteTarget } : null}
        onConfirmProfileDelete={async (profileId, deleteCards) => {
          await deleteProfile(profileId, deleteCards)
          const s = await window.api.app.getSettings()
          setSettings(s)
          await useDashboardStore.getState().loadSnapshot()
          setSidebarDeleteTarget(null)
        }}
      />

      {!locked ? <WelcomePage
        companies={companies}
        profiles={profiles}
        activeCompany={activeCompany}
        activeProfileId={activeProfileId}
        setActiveCompany={setActiveCompany ?? (() => {})}
        setCompanies={setCompanies}
        handleCreateAndAuthProfile={handleCreateAndAuthProfile}
        loadProfiles={loadProfiles || (async () => {})}
        setToast={setToast}
      /> : null}

      {locked ? (
        <LockOverlay
          unlocking={unlocking}
          onUnlock={() => {
            setUnlocking(true)
            void window.api.app.unlock().finally(() => setUnlocking(false))
          }}
        />
      ) : null}
    </>
  )
}
