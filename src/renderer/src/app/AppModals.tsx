import { AddPowerHost } from '../layout/AddPowerHost'
import { SystemHost } from '../layout/SystemHost'
import { EmbedSnapshot } from '../layout/EmbedSnapshot'
import { CountryHost } from '../layout/CountryHost'
import { DomainHost } from '../layout/DomainHost'
import { SuiteSlotHost } from '../layout/SuiteSlotHost'
import { CreateCardHost } from '../layout/CreateCardHost'
import { CosmosInfoHost } from '../components/cosmos-info'
import { HubsHost } from '../../../hubs/ui'
import { ModalOrchestrator } from '../layout/ModalOrchestrator'

import type { AppCtx } from './use-app'

export function AppModals({ c }: { c: AppCtx }): React.JSX.Element | null {
  const { companies, companyProfiles, activeProfile, profiles, activeProfileId, loadProfiles, deleteProfile, cmdkOpen, setCmdkOpen, setShowObserverView, sidebarDeleteTarget, setSidebarDeleteTarget, unifiedSettingsOpen, setUnifiedSettingsOpen, unifiedSettingsTab, setUnifiedSettingsTab, platformSettings, setPlatformSettings, newProfileModalOpen, setNewProfileModalOpen, initialNewProfileEmail, setInitialNewProfileEmail, accountsModalOpen, setAccountsModalOpen, controlModalSource, setControlModalSource, settings, setSettings, locked, unlocking, setUnlocking, setAdminAuthenticated, setCompanies, setSplitSecondary, activeCompany, setActiveCompany, showDashboardSettingsHub, setShowDashboardSettingsHub, showProjectSettingsModal, setShowProjectSettingsModal, showAgentPromptHub, setShowAgentPromptHub, showAgentWorkingHub, setShowAgentWorkingHub, tabObservabilityOpen, setTabObservabilityOpen, tabObservabilityTab, observabilityScope, apiDrawerState, setApiDrawerState, setToast, snapshot, isBasicActive, activeCardProject, resolvedActiveCardProject, handleSelectProfile, handleSelectCustomLink, handleSidebarSelectApp, handleCreateAndAuthProfile, handleOpenWorkspace, activeAgentPlatform, activePlatformSource, activeConnectionStatus, activePartitionKey, activeAgentName, activeViewUrl, resolvedActiveTabTitle, activeProjectAgentSettings, handleSaveAgentPrompt, handleResetAgentPrompt, allProjectsList, commandPaletteProjects } = c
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
        accountsModalOpen={accountsModalOpen}
        setAccountsModalOpen={setAccountsModalOpen}
        sidebarDeleteTarget={sidebarDeleteTarget}
        setSidebarDeleteTarget={setSidebarDeleteTarget}
        companies={companies}
        activeProfileId={activeProfileId}
        setCompanies={setCompanies}
        handleSelectCustomLink={handleSelectCustomLink}
        unlocking={unlocking}
        setUnlocking={setUnlocking}
      />
      <AddPowerHost />
      <SystemHost />
      <EmbedSnapshot />
      <CountryHost />
      <DomainHost />
      <CosmosInfoHost />
      <SuiteSlotHost />
      <CreateCardHost profiles={companyProfiles} activeProfileId={activeProfileId} companyName={activeCompany?.name} isBasicActive={isBasicActive} setToast={setToast} onAddProfile={() => setNewProfileModalOpen(true)} />
      <HubsHost companyId={activeCompany?.id ?? companies[0]?.id ?? ''} readOnly={activeProfile?.accountScope === 'observer'} />
    </>
  )
}
