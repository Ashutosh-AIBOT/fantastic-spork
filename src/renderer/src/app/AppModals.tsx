import { AddPowerHost } from '../layout/AddPowerHost'
import { HubsHost } from '../../../hubs/ui'
import { ModalOrchestrator } from '../layout/ModalOrchestrator'

import type { AppCtx } from './use-app'

export function AppModals({ c }: { c: AppCtx }): React.JSX.Element | null {
  const { companies, activeProfile, profiles, activeProfileId, loadProfiles, deleteProfile, cmdkOpen, setCmdkOpen, setShowObserverView, sidebarDeleteTarget, setSidebarDeleteTarget, unifiedSettingsOpen, setUnifiedSettingsOpen, unifiedSettingsTab, setUnifiedSettingsTab, platformSettings, setPlatformSettings, addPlatformOpen, setAddPlatformOpen, newProfileModalOpen, setNewProfileModalOpen, initialNewProfileEmail, setInitialNewProfileEmail, newProjectModalOpen, setNewProjectModalOpen, accountsModalOpen, setAccountsModalOpen, cardPickerOpen, setCardPickerOpen, cardAddProject, setCardAddProject, controlModalSource, setControlModalSource, settings, setSettings, locked, unlocking, setUnlocking, setAdminAuthenticated, showOnboarding, setShowOnboarding, setSplitSecondary, activeCompany, setActiveCompany, showDashboardSettingsHub, setShowDashboardSettingsHub, showProjectSettingsModal, setShowProjectSettingsModal, showAgentPromptHub, setShowAgentPromptHub, showAgentWorkingHub, setShowAgentWorkingHub, tabObservabilityOpen, setTabObservabilityOpen, tabObservabilityTab, observabilityScope, createCardModalOpen, setCreateCardModalOpen, apiDrawerState, setApiDrawerState, setToast, snapshot, isBasicActive, activeCardProject, resolvedActiveCardProject, handleSelectProfile, handleSelectCustomLink, handleSidebarSelectApp, handleCreateAndAuthProfile, handleOpenWorkspace, activeAgentPlatform, activePlatformSource, activeConnectionStatus, activePartitionKey, activeAgentName, activeViewUrl, resolvedActiveTabTitle, activeProjectAgentSettings, handleSaveAgentPrompt, handleResetAgentPrompt, allProjectsList, commandPaletteProjects } = c
  return (
    <>
      <ModalOrchestrator
        activeCardProject={activeCardProject}
        controlModalSource={controlModalSource}
        setControlModalSource={setControlModalSource}
        setToast={setToast}
        apiDrawerState={apiDrawerState}
        setApiDrawerState={setApiDrawerState}
        activePartitionKey={activePartitionKey}
        createCardModalOpen={createCardModalOpen}
        setCreateCardModalOpen={setCreateCardModalOpen}
        activeProfileId={activeProfileId}
        profiles={profiles}
        showDashboardSettingsHub={showDashboardSettingsHub}
        setShowDashboardSettingsHub={setShowDashboardSettingsHub}
        allProjectsList={allProjectsList}
        snapshot={snapshot}
        showAgentPromptHub={showAgentPromptHub}
        setShowAgentPromptHub={setShowAgentPromptHub}
        activeAgentPlatform={activeAgentPlatform}
        activeAgentName={activeAgentName}
        activeProjectAgentSettings={activeProjectAgentSettings}
        handleSaveAgentPrompt={handleSaveAgentPrompt}
        handleResetAgentPrompt={handleResetAgentPrompt}
        showAgentWorkingHub={showAgentWorkingHub}
        setShowAgentWorkingHub={setShowAgentWorkingHub}
        tabObservabilityOpen={tabObservabilityOpen}
        setTabObservabilityOpen={setTabObservabilityOpen}
        tabObservabilityTab={tabObservabilityTab}
        observabilityScope={observabilityScope}
        activeViewUrl={activeViewUrl}
        resolvedActiveTabTitle={resolvedActiveTabTitle}
        resolvedActiveCardProject={resolvedActiveCardProject}
        activeCompany={activeCompany}
        setActiveCompany={setActiveCompany}
        loadProfiles={loadProfiles}
        activeConnectionStatus={activeConnectionStatus}
        activePlatformSource={activePlatformSource}
        showProjectSettingsModal={showProjectSettingsModal}
        setShowProjectSettingsModal={setShowProjectSettingsModal}
        cmdkOpen={cmdkOpen}
        setCmdkOpen={setCmdkOpen}
        locked={locked}
        commandPaletteProjects={commandPaletteProjects}
        setShowObserverView={setShowObserverView}
        handleSelectProfile={handleSelectProfile}
        handleSidebarSelectApp={handleSidebarSelectApp}
        handleOpenWorkspace={handleOpenWorkspace}
        settings={settings}
        setSplitSecondary={setSplitSecondary}
        unifiedSettingsOpen={unifiedSettingsOpen}
        setUnifiedSettingsOpen={setUnifiedSettingsOpen}
        unifiedSettingsTab={unifiedSettingsTab}
        setUnifiedSettingsTab={setUnifiedSettingsTab}
        setSettings={setSettings}
        deleteProfile={deleteProfile}
        setAdminAuthenticated={setAdminAuthenticated}
        newProfileModalOpen={newProfileModalOpen}
        setNewProfileModalOpen={setNewProfileModalOpen}
        initialNewProfileEmail={initialNewProfileEmail}
        setInitialNewProfileEmail={setInitialNewProfileEmail}
        handleCreateAndAuthProfile={handleCreateAndAuthProfile}
        platformSettings={platformSettings}
        setPlatformSettings={setPlatformSettings}
        newProjectModalOpen={newProjectModalOpen}
        setNewProjectModalOpen={setNewProjectModalOpen}
        isBasicActive={isBasicActive}
        addPlatformOpen={addPlatformOpen}
        setAddPlatformOpen={setAddPlatformOpen}
        accountsModalOpen={accountsModalOpen}
        setAccountsModalOpen={setAccountsModalOpen}
        cardPickerOpen={cardPickerOpen}
        setCardPickerOpen={setCardPickerOpen}
        cardAddProject={cardAddProject}
        setCardAddProject={setCardAddProject}
        sidebarDeleteTarget={sidebarDeleteTarget}
        setSidebarDeleteTarget={setSidebarDeleteTarget}
        showOnboarding={showOnboarding}
        setShowOnboarding={setShowOnboarding}
        handleSelectCustomLink={handleSelectCustomLink}
        unlocking={unlocking}
        setUnlocking={setUnlocking}
      />
      <AddPowerHost />
      <HubsHost companyId={activeCompany?.id ?? companies[0]?.id ?? ''} readOnly={activeProfile?.accountScope === 'observer'} />
    </>
  )
}
