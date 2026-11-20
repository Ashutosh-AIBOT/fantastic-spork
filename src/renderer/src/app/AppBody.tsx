import { useEffect } from 'react'
import { isPowerOn } from '../../../shared/powers'
import { suiteRegistry } from '../../../shared/suites'
import { useHomeView } from '../lib/cosmos'
import { useCardsMode } from '../lib/cards-mode'
import { useAddPowerUi } from '../lib/add-power-ui'
import type { AppId } from '../../../shared/types'
import { SidebarContainer } from '../layout/SidebarContainer'
import { useDashboardStore } from '../hooks/useDashboard'
import { RightTabActionSidebar } from '../platforms/components/RightTabActionSidebar'
import { viewportBounds } from '../layout/AppGeometry'
import { AppViewRouter } from '../layout/AppViewRouter'
import { useSystemUi } from '../lib/system-ui'
import { useObservatory } from '../lib/cosmos'
import { useNavMode } from '../lib/nav-mode'

import type { AppCtx } from './use-app'

export function AppBody({ c }: { c: AppCtx }): React.JSX.Element | null {
  const { profiles, activeProfileId, activeAppId, loadProfiles, pinFromAvailable, unpinWorkspace, applyProfileUpdate, email, setEmail, localAuthPhase, statusLine, showObserverView, setShowObserverView, setSidebarDeleteTarget, setUnifiedSettingsOpen, setUnifiedSettingsTab, setPlatformSettings, setNewProfileModalOpen, setAccountsModalOpen, activeCustomLinkId, setControlModalSource, setShowProjectCardLogsModal, settings, setSettings, unreadCounts, setSplitSecondary, activeCompany, sidebarPanelMode, setSidebarPanelMode, showCompanyObservability, setShowCompanyObservability, setShowDashboardSettingsHub, setShowProjectSettingsModal, setShowAgentPromptHub, setShowAgentWorkingHub, setTabObservabilityOpen, setTabObservabilityTab, setObservabilityScope, activeHub, setActiveHub, setToast, activeProfile, whatsappSigningIn, authPhase, browserAuthBusy, snapshot, basicActiveTab, splitMode, rightControlSidebarOpen, setRightControlSidebarOpen, showCosmicCard, showDashboard, activeCardProject, resolvedActiveCardProject, setSidebarCollapsed, handleAddGoogle, handleSidebarResizeStart, handleSelectProfile, handleSelectCustomLink, handleSidebarSelectApp, handleCancelChrome, handleOpenWorkspace, topbarMode, setTopbarMode, isNewTab, isDashboardActive, activeAgentPlatform, activePlatformSource, activeConnectionStatus, activeAgentName, activeViewUrl, resolvedActiveTabTitle, handleOmniboxNavigate, companyProfiles, projectsList, activePlatformControl, showEmbed, splitOn, handleAuthDockBounds, handleBoundsChange, activeTabId } = c
  // A full-control suite is shown only when this card has added its power (Add Power).
  const powerProject = activeCardProject ?? resolvedActiveCardProject
  const suiteId = activePlatformControl?.platform
  const suitePower = suiteId && powerProject ? { suiteId, suiteName: suiteRegistry.get(suiteId)?.name ?? suiteId, allowed: isPowerOn(powerProject.powers, suiteId), projectId: powerProject.id } : null
  const home = useHomeView()
  const hubMode = useCardsMode((s) => s.mode) === 'hub' && !home
  const sysCard = useSystemUi((s) => s.card); const sysActive = useSystemUi((s) => s.active)
  const observed = useObservatory((s) => s.view); const navMode = useNavMode((s) => s.mode)
  const sysView = observed === 'system' && navMode === 'company'
  const systemMain = sysActive && sysView && sysCard ? sysCard : null
  // Site tabs are native views drawn above the page: hide them while the hub page is shown, bring them back after.
  useEffect(() => {
    if (!hubMode) return undefined
    void window.api?.profiles?.setEmbedVisible?.(false)
    return () => { void window.api?.profiles?.setEmbedVisible?.(true) }
  }, [hubMode])
  useEffect(() => {
    if (!systemMain) return undefined
    void window.api?.profiles?.setEmbedVisible?.(false)
    return () => { void window.api?.profiles?.setEmbedVisible?.(true) }
  }, [systemMain])
  const openAddPower = (): void => { if (powerProject) useAddPowerUi.getState().show(powerProject.id) }
  return (
    <>
      <div className="app-body flex flex-1 w-full h-[calc(100vh-76px)] overflow-hidden relative">
        {!home && !hubMode && !systemMain && (
        <SidebarContainer
          settings={settings}
          setSettings={setSettings}
          sidebarPanelMode={sidebarPanelMode}
          setSidebarPanelMode={setSidebarPanelMode}
          setSidebarCollapsed={setSidebarCollapsed}
          companyProfiles={companyProfiles}
          profiles={profiles}
          activeProfileId={activeProfileId}
          activeAppId={activeAppId}
          unreadCounts={unreadCounts}
          statusLine={statusLine}
          email={email}
          browserAuthBusy={browserAuthBusy}
          localAuthPhase={localAuthPhase}
          handleCancelChrome={handleCancelChrome}
          setEmail={setEmail}
          handleAddGoogle={handleAddGoogle}
          handleSelectProfile={handleSelectProfile}
          handleSidebarSelectApp={handleSidebarSelectApp}
          handleOpenWorkspace={handleOpenWorkspace}
          pinFromAvailable={pinFromAvailable}
          unpinWorkspace={unpinWorkspace}
          applyProfileUpdate={applyProfileUpdate}
          setSplitSecondary={setSplitSecondary}
          loadProfiles={loadProfiles}
          setUnifiedSettingsTab={setUnifiedSettingsTab}
          setUnifiedSettingsOpen={setUnifiedSettingsOpen}
          setPlatformSettings={setPlatformSettings}
          setNewProfileModalOpen={setNewProfileModalOpen}
          setSidebarDeleteTarget={setSidebarDeleteTarget}
          setShowObserverView={setShowObserverView}
          activeCustomLinkId={activeCustomLinkId}
          handleSelectCustomLink={handleSelectCustomLink}
          setAccountsModalOpen={setAccountsModalOpen}
          setToast={setToast}
          activeCardProject={activeCardProject}
          setControlModalSource={setControlModalSource}
          setTopbarMode={setTopbarMode}
          setShowCompanyObservability={setShowCompanyObservability}
          setActiveHub={setActiveHub}
          handleSidebarResizeStart={handleSidebarResizeStart}
          snapshot={snapshot}
        />
        )}
      
        <AppViewRouter
          systemCard={systemMain ? { card: systemMain, onBack: () => useSystemUi.getState().setCard(null) } : undefined}
          hubsPage={hubMode ? { companyId: activeCompany?.id ?? c.companies?.[0]?.id ?? '', readOnly: activeProfile?.accountScope === 'observer' } : undefined}
          homeStart={home && activeTabId === 'tab_start'}
          splitOn={splitOn}
          browserAuthBusy={browserAuthBusy}
          authPhase={authPhase}
          handleAuthDockBounds={handleAuthDockBounds}
          handleCancelChrome={handleCancelChrome}
          whatsappSigningIn={whatsappSigningIn}
          showCompanyObservability={showCompanyObservability}
          activeCompany={activeCompany}
          companyProfiles={companyProfiles}
          projectsList={projectsList}
          setShowCompanyObservability={setShowCompanyObservability}
          setTopbarMode={setTopbarMode}
          activeHub={activeHub}
          activeProfile={activeProfile}
          setActiveHub={setActiveHub}
          topbarMode={topbarMode}
          isNewTab={isNewTab}
          handleOmniboxNavigate={handleOmniboxNavigate}
          handleBoundsChange={handleBoundsChange}
          showObserverView={showObserverView}
          setShowObserverView={setShowObserverView}
          showCosmicCard={showCosmicCard}
          sidebarLook={settings.sidebarLook ?? 'new-cosmic'}
          showDashboard={showDashboard}
          showEmbed={showEmbed}
          basicActiveTab={basicActiveTab}
        />
      
        {!home && !hubMode && (
        <RightTabActionSidebar
          open={rightControlSidebarOpen}
          onClose={() => setRightControlSidebarOpen(false)}
          onToggleOpen={() => {
            setRightControlSidebarOpen((prev) => {
              const next = !prev
              window.requestAnimationFrame(() => {
                const bounds = viewportBounds()
                if (topbarMode === 'browser' && activeCustomLinkId) {
                  void window.api.profiles.updateBounds(bounds)
                } else if (activeProfileId && activeAppId && showEmbed && !splitOn) {
                  void window.api.profiles.updateBounds(bounds)
                }
              })
              return next
            })
          }}
          currentUrl={activeViewUrl}
          activeTabTitle={resolvedActiveTabTitle}
          platformControl={suitePower && !suitePower.allowed ? undefined : activePlatformControl}
          suitePower={suitePower}
          onOpenAddPower={powerProject ? openAddPower : undefined}
          onReauthenticate={activePlatformSource ? () => {
            if (activeCardProject && activePlatformSource) {
              const pId = activePlatformSource.profileId || activeProfileId || profiles[0]?.id || 'default'
              const platform = (activePlatformSource.platform || 'slack') as AppId
              void window.api.profiles.startCardAppLogin({
                projectId: activeCardProject.id,
                profileId: pId,
                appId: platform,
                bounds: viewportBounds()
              })
            }
          } : undefined}
          companyName={activeCompany?.name}
          profileName={activeProfile?.displayName || activeProfile?.customName}
          projectName={resolvedActiveCardProject?.name || resolvedActiveCardProject?.teamName || activeCardProject?.name || activeCardProject?.teamName}
          projectClient={resolvedActiveCardProject?.clientName || activeCardProject?.clientName}
          projectDescription={resolvedActiveCardProject?.workflowStatus ? `Workflow Status: ${resolvedActiveCardProject.workflowStatus}` : (activeCardProject?.workflowStatus ? `Workflow Status: ${activeCardProject.workflowStatus}` : undefined)}
          platform={activeAgentPlatform}
          connectionStatus={activeConnectionStatus}
          cardType={topbarMode === 'browser' ? 'Web Tab' : basicActiveTab}
          agentName={activeAgentName}
          agentModel="Nemotron 3.5"
          agentWriteEnabled={activePlatformSource?.channels?.some((c) => c.agentWrite) ?? true}
          isSplitMode={splitMode === 'split'}
          onToggleSplitView={() => {
            const current = useDashboardStore.getState().splitMode
            useDashboardStore.getState().setSplitMode(current === 'split' ? 'normal' : 'split')
          }}
          isDashboard={isDashboardActive}
          onOpenDashboardSettings={() => setShowDashboardSettingsHub(true)}
          onOpenDashboardEdit={() => setShowDashboardSettingsHub(true)}
          onOpenProjectSettings={() => {
            if (resolvedActiveCardProject) {
              setShowProjectSettingsModal(true)
            } else {
              setShowDashboardSettingsHub(true)
            }
          }}
          onOpenAgentPrompt={() => setShowAgentPromptHub(true)}
          onOpenAgentWorking={() => setShowAgentWorkingHub(true)}
          onOpenProjectCardLogs={() => setShowProjectCardLogsModal(true)}
          onOpenProjectObservability={() => {
            setObservabilityScope('project')
            setTabObservabilityTab('security')
            setTabObservabilityOpen(true)
          }}
          onOpenTabObservability={(initialTab = 'apis', scope = 'tab') => {
            setObservabilityScope(scope)
            setTabObservabilityTab(initialTab)
            setTabObservabilityOpen(true)
          }}
          onWidthChange={() => {
            const bounds = viewportBounds()
            if (topbarMode === 'browser' && activeCustomLinkId) {
              void window.api.profiles.updateBounds(bounds)
            }
          }}
        />
        )}
      </div>
    </>
  )
}
