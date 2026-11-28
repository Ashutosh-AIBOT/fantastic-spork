import { AddPowerHost } from '../layout/AddPowerHost'
import { SystemHost } from '../layout/SystemHost'
import { WorldSwitchBar } from '../layout/WorldSwitchBar'
import { EmbedSnapshot } from '../layout/EmbedSnapshot'
import { SuiteSlotHost } from '../layout/SuiteSlotHost'
import { CreateCardHost } from '../layout/CreateCardHost'
import { CosmosInfoHost } from '../components/cosmos-info'
import { HubsHost } from '../../../hubs/ui'
import { ModalOrchestrator } from '../layout/ModalOrchestrator'

import type { AppCtx } from './use-app'

export function AppModals({ c }: { c: AppCtx }): React.JSX.Element | null {
  const {
    companies, companyProfiles, activeProfile, profiles, activeProfileId, loadProfiles, deleteProfile,
    cmdkOpen, setCmdkOpen, setShowObserverView, sidebarDeleteTarget, setSidebarDeleteTarget,
    unifiedSettingsOpen, setUnifiedSettingsOpen, unifiedSettingsTab, setUnifiedSettingsTab,
    platformSettings, setPlatformSettings, newProfileModalOpen, setNewProfileModalOpen,
    initialNewProfileEmail, setInitialNewProfileEmail, accountsModalOpen, setAccountsModalOpen,
    controlModalSource, setControlModalSource, settings, setSettings, locked, unlocking, setUnlocking,
    setAdminAuthenticated, setCompanies, setSplitSecondary, activeCompany, setActiveCompany,
    showDashboardSettingsHub, setShowDashboardSettingsHub, showProjectSettingsModal, setShowProjectSettingsModal,
    showAgentPromptHub, setShowAgentPromptHub, showAgentWorkingHub, setShowAgentWorkingHub,
    tabObservabilityOpen, setTabObservabilityOpen, tabObservabilityTab, observabilityScope,
    apiDrawerState, setApiDrawerState, setToast, snapshot, isBasicActive, activeCardProject,
    resolvedActiveCardProject, handleSelectProfile, handleSelectCustomLink, handleSidebarSelectApp,
    handleCreateAndAuthProfile, handleOpenWorkspace, activeAgentPlatform, activePlatformSource,
    activeConnectionStatus, activePartitionKey, activeAgentName, activeViewUrl, resolvedActiveTabTitle,
    activeProjectAgentSettings, handleSaveAgentPrompt, handleResetAgentPrompt, allProjectsList,
    commandPaletteProjects
  } = c

  return (
    <>
      <ModalOrchestrator
        hubs={{
          activeCardProject, resolvedActiveCardProject, activeCompany, allProjectsList, snapshot,
          controlModalSource, setControlModalSource, setToast, apiDrawerState, setApiDrawerState,
          activePartitionKey, showDashboardSettingsHub, setShowDashboardSettingsHub,
          showAgentPromptHub, setShowAgentPromptHub, activeAgentPlatform, activeAgentName,
          activeProjectAgentSettings, handleSaveAgentPrompt, handleResetAgentPrompt,
          showAgentWorkingHub, setShowAgentWorkingHub, tabObservabilityOpen, setTabObservabilityOpen,
          tabObservabilityTab, observabilityScope, activeViewUrl, resolvedActiveTabTitle,
          activeConnectionStatus, activePlatformSource, showProjectSettingsModal, setShowProjectSettingsModal
        }}
        palette={{
          open: cmdkOpen, setOpen: setCmdkOpen, projects: commandPaletteProjects, setShowObserverView,
          handleSelectProfile, handleSidebarSelectApp, handleOpenWorkspace
        }}
        settingsUi={{
          settings, setSettings, setSplitSecondary,
          unifiedOpen: unifiedSettingsOpen, setUnifiedOpen: setUnifiedSettingsOpen,
          unifiedTab: unifiedSettingsTab, setUnifiedTab: setUnifiedSettingsTab,
          setAdminAuthenticated, platformSettings, setPlatformSettings, handleSelectCustomLink
        }}
        accounts={{
          profiles, companies, activeCompany, setActiveCompany, setCompanies, activeProfileId,
          loadProfiles, deleteProfile, newProfileOpen: newProfileModalOpen, setNewProfileOpen: setNewProfileModalOpen,
          initialNewProfileEmail, setInitialNewProfileEmail, handleCreateAndAuthProfile,
          accountsOpen: accountsModalOpen, setAccountsOpen: setAccountsModalOpen,
          sidebarDeleteTarget, setSidebarDeleteTarget
        }}
        lock={{ locked, unlocking, setUnlocking, setToast }}
      />
      <AddPowerHost />
      <SystemHost />
      <WorldSwitchBar />
      <EmbedSnapshot />
      <CosmosInfoHost />
      <SuiteSlotHost />
      <CreateCardHost profiles={companyProfiles} activeProfileId={activeProfileId} companyName={activeCompany?.name} isBasicActive={isBasicActive} setToast={setToast} onAddProfile={() => setNewProfileModalOpen(true)} />
      <HubsHost companyId={activeCompany?.id ?? companies[0]?.id ?? ''} readOnly={activeProfile?.accountScope === 'observer'} />
    </>
  )
}
