import { useEffect } from 'react'
import { isPowerOn } from '../../../shared/powers'
import { suiteRegistry } from '../../../shared/suites'
import { useHomeView } from '../lib/cosmos'
import { useAddPowerUi } from '../lib/add-power-ui'
import type { AppId } from '../../../shared/types'
import { SidebarContainer } from '../layout/SidebarContainer'
import { useDashboardStore } from '../hooks/useDashboard'
import { RightTabActionSidebar } from '../platforms/components/RightTabActionSidebar'
import { viewportBounds } from '../layout/AppGeometry'
import { AppViewRouter } from '../layout/AppViewRouter'
import { useActiveCompanyId } from '../lib/active-company'
import { useSpecialCardUi } from '../lib/special-card-ui'
import { useCurrentCard } from '../lib/activity/use-card-activity'
import { CardMascot } from '../components/smart-ai'

import type { AppCtx } from './use-app'

export function AppBody({ c }: { c: AppCtx }): React.JSX.Element | null {
  const { profiles, activeProfileId, activeAppId, pinFromAvailable, unpinWorkspace, applyProfileUpdate, email, setEmail, localAuthPhase, statusLine, showObserverView, setShowObserverView, setSidebarDeleteTarget, setUnifiedSettingsOpen, setUnifiedSettingsTab, setPlatformSettings, setNewProfileModalOpen, setAccountsModalOpen, activeCustomLinkId, setControlModalSource, setShowProjectCardLogsModal, settings, setSettings, unreadCounts, setSplitSecondary, activeCompany, sidebarPanelMode, setSidebarPanelMode, showCompanyObservability, setShowCompanyObservability, setShowDashboardSettingsHub, setShowProjectSettingsModal, setShowAgentPromptHub, setShowAgentWorkingHub, setTabObservabilityOpen, setTabObservabilityTab, setObservabilityScope, activeHub, setActiveHub, setToast, activeProfile, whatsappSigningIn, authPhase, browserAuthBusy, snapshot, basicActiveTab, splitMode, rightControlSidebarOpen, setRightControlSidebarOpen, showCosmicCard, showDashboard, activeCardProject, resolvedActiveCardProject, setSidebarCollapsed, handleAddGoogle, handleSidebarResizeStart, handleSelectProfile, handleSelectCustomLink, handleSidebarSelectApp, handleCancelChrome, handleOpenWorkspace, topbarMode, setTopbarMode, isNewTab, isDashboardActive, activeAgentPlatform, activePlatformSource, activeConnectionStatus, activeAgentName, activeViewUrl, resolvedActiveTabTitle, handleOmniboxNavigate, companyProfiles, projectsList, activePlatformControl, showEmbed, splitOn, handleAuthDockBounds, handleBoundsChange, activeTabId } = c
  // A full-control suite is shown only when this card has added its power (Add Power).
  const powerProject = activeCardProject ?? resolvedActiveCardProject
  const suiteId = activePlatformControl?.platform === 'website-control' ? undefined : activePlatformControl?.platform // the website control is not a power: it is always there on a website tab
  const suitePower = suiteId && powerProject ? { suiteId, suiteName: suiteRegistry.get(suiteId)?.name ?? suiteId, allowed: isPowerOn(powerProject.powers, suiteId), projectId: powerProject.id } : null
  const home = useHomeView()
  const cardCtx = useCurrentCard((s) => s.ctx)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const companyId = c.activeCompany?.id ?? null
  useEffect(() => { useActiveCompanyId.setState({ id: companyId }) }, [companyId])
  const hubMode = false
  // Site tabs are native views drawn above the page: hide them while the hub page is shown, bring them back after.
  useEffect(() => {
    if (!hubMode) return undefined
    void window.api?.profiles?.setEmbedVisible?.(false)
    return () => { void window.api?.profiles?.setEmbedVisible?.(true) }
  }, [hubMode])
  const openAddPower = (): void => { if (powerProject) useAddPowerUi.getState().show(powerProject.id) }
  return (
    <>
      <div className="app-body flex flex-1 w-full min-h-0 overflow-hidden relative" data-view={home ? 'home' : 'work'}>
        {(!home || Boolean(specialKind)) && !hubMode && (
        <SidebarContainer
          layout={{
            settings,
            setSettings,
            panelMode: sidebarPanelMode,
            setPanelMode: setSidebarPanelMode,
            setCollapsed: setSidebarCollapsed,
            onResizeStart: handleSidebarResizeStart
          }}
          auth={{
            email,
            setEmail,
            statusLine,
            browserAuthBusy,
            localAuthPhase,
            onAddGoogle: handleAddGoogle,
            onCancelGoogle: handleCancelChrome
          }}
          profiles={{
            companyProfiles,
            profiles,
            activeProfileId,
            activeAppId,
            activeCustomLinkId,
            unreadCounts,
            onSelectProfile: handleSelectProfile,
            onSelectApp: handleSidebarSelectApp,
            onOpenWorkspace: handleOpenWorkspace,
            onSelectCustomLink: handleSelectCustomLink,
            onPinFromAvailable: pinFromAvailable,
            onUnpinWorkspace: unpinWorkspace,
            onApplyProfileUpdate: applyProfileUpdate
          }}
          actions={{
            activeCardProject,
            snapshot,
            onSetSplitSecondary: setSplitSecondary,
            onOpenSettings: (tab) => { setUnifiedSettingsTab(tab); setUnifiedSettingsOpen(true) },
            onSetPlatformSettings: setPlatformSettings,
            onOpenNewProfile: () => setNewProfileModalOpen(true),
            onDeleteTarget: setSidebarDeleteTarget,
            onOpenAccounts: () => setAccountsModalOpen(true),
            onSetToast: setToast,
            onSetControlModalSource: setControlModalSource,
            onOpenXomniFull: () => {
              if (!activeCardProject) return
              setTopbarMode('card')
              setShowCompanyObservability(false)
              setActiveHub(null)
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useDashboardStore.getState().setBasicNavigation(activeCardProject.id, 'xomni')
            }
          }}
        />
        )}
      
        <AppViewRouter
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
        {cardCtx.cardId !== 'app' ? (
          <CardMascot scope="card" id={cardCtx.cardId} title={cardCtx.label} level={cardCtx.level} />
        ) : null}
      </div>
    </>
  )
}
