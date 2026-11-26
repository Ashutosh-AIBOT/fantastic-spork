// Second half: topbar, tabs, viewport bounds and overlays, built from the first half.
import { useCallback, useEffect, useMemo } from 'react'
import { splitBounds, viewportBounds } from '../layout/AppGeometry'
import { useAppNavigation } from '../layout/useAppNavigation'
import { useNavModeSync } from './use-nav-mode-sync'
import { useCardOmnibox } from '../layout/useCardOmnibox'
import { pickControlProject } from '../layout/platform-control'
import { useActivePlatformControl } from '../layout/suite-controls'
import { useTopbarMenuStore } from '../lib/topbar-menu-store'
import { useCreateCardUi } from '../lib/create-card-ui'
import { useSpecialCardUi } from '../lib/special-card-ui'

import type { AppStateA } from './use-app-state'

/** Returns true only for card tabs backed by a native WebContentsView embed (not React pages like dashboard, xomni, or c:page:*). */
export function isCardEmbedTab(tab: string | null | undefined): boolean {
  if (!tab) return false
  if (tab === 'slack' || tab === 'teams' || tab === 'whatsapp') return true
  if (tab.startsWith('c:preset:') || tab.startsWith('c:link:')) return true
  return tab.startsWith('c:slack') || tab.startsWith('c:teams') || tab.startsWith('c:whatsapp')
}

export function useAppLayout(a: AppStateA) {
  const createCardOpen = useCreateCardUi((s) => s.type !== null)
  const hasSpecialCard = useSpecialCardUi((s) => s.activeKind !== null)
  const specialTab = useSpecialCardUi((s) => s.activeTab)
  const isSpecialEmbedTab =
    hasSpecialCard && (specialTab === 'hermes' || specialTab === 'paperclip' || specialTab === 'openclaw')
  const { profiles, activeProfileId, activeAppId, email, setEmail, localAuthPhase, setLocalAuthPhase, setStatusLine, cmdkOpen, setCmdkOpen, showObserverView, setShowObserverView, sidebarDeleteTarget, unifiedSettingsOpen, setUnifiedSettingsOpen, setUnifiedSettingsTab, platformSettings, newProfileModalOpen, setNewProfileModalOpen, setInitialNewProfileEmail, accountsModalOpen, activeCustomLinkId, setActiveCustomLinkId, controlModalSource, setControlModalSource, settings, setSettings, locked, adminAuthenticated, showOnboarding, splitSecondary, companies, setCompanies, activeCompany, setActiveCompany, setSidebarPanelMode, showCompanyObservability, setShowCompanyObservability, showDashboardSettingsHub, showAgentPromptHub, showAgentWorkingHub, tabObservabilityOpen, activeHub, setActiveHub, apiDrawerState, lastAppByProfile, sidebarCollapsedRef, toastTimerRef, showToast, setToast, browserAuthBusy, snapshot, basicActiveTab, setRightControlSidebarOpen, showCosmicCard, showDashboard, activeCardProject, resolvedActiveCardProject } = a
  const {
    setSidebarCollapsed,
    handleAddGoogle,
    handleSidebarResizeStart,
    handleSelectProfile,
    handleSelectCustomLink,
    handleSidebarSelectApp,
    handleCreateAndAuthProfile,
    handleCancelChrome,
    handleOpenWorkspace
  } = useAppNavigation({
    adminAuthenticated,
    settings,
    setSettings,
    sidebarCollapsedRef,
    toastTimerRef,
    showToast,
    setToast,
    showCosmicCard,
    activeProfileId,
    activeCompanyId: activeCompany?.id,
    setActiveCustomLinkId,
    setLocalAuthPhase,
    setStatusLine,
    lastAppByProfile,
    setUnifiedSettingsTab,
    setUnifiedSettingsOpen,
    unifiedSettingsOpen,
    setCmdkOpen,
    cmdkOpen,
    showObserverView,
    setShowObserverView,
    browserAuthBusy,
    localAuthPhase,
    locked,
    email,
    setEmail,
    setInitialNewProfileEmail,
    setNewProfileModalOpen
  })

  const {
    topbarMode,
    setTopbarMode,
    isNewTab,
    setIsNewTab,
    tabs,
    activeTabId,
    isDashboardActive,
    activeAgentPlatform,
    activePlatformSource,
    activeConnectionStatus,
    activePartitionKey,
    activeAgentName,
    activeViewUrl,
    resolvedActiveTabTitle,
    activeProjectAgentSettings,
    handleSaveAgentPrompt,
    handleResetAgentPrompt,
    handleSelectTab,
    handleCloseTab,
    handleNewTab,
    handleOmniboxNavigate,
    handleSelectProjectFromNavbar,
    handleCreateCompany,
    allProjectsList,
    companyProfiles,
    projectsList,
    handleRenameProject,
    pinnedProjects,
    handleSelectPinnedProject,
    projectCardTabs
  } = useCardOmnibox({
    companies,
    setCompanies,
    activeCompany,
    setActiveCompany,
    profiles,
    activeProfileId,
    activeAppId,
    activeCardProject,
    resolvedActiveCardProject,
    basicActiveTab,
    showDashboard,
    settings,
    setToast,
    setShowCompanyObservability,
    setActiveHub,
    setSidebarPanelMode,
    activeCustomLinkId,
    setActiveCustomLinkId
  })

  useNavModeSync({ activeTabId, handleSelectTab, activeCardId: (activeCardProject ?? resolvedActiveCardProject)?.id ?? null, handleSelectProjectFromNavbar, setTopbarMode })

  const commandPaletteProjects = useMemo(() => {
    if (!snapshot?.projects) return []
    return snapshot.projects
      .map((p) => {
        const proj = (p as any).project ?? p
        if (!proj || !proj.id) return null
        return {
          id: String(proj.id),
          name: String(proj.name || 'Untitled Project'),
          clientName: proj.clientName ? String(proj.clientName) : undefined
        }
      })
      .filter(Boolean) as Array<{ id: string; name: string; clientName?: string }>
  }, [snapshot])

  const handleOpenPlatformControl = useCallback(() => {
    if (activePlatformSource) {
      void window.api?.profiles?.setEmbedVisible?.(false)
      setControlModalSource(activePlatformSource)
    } else {
      setRightControlSidebarOpen((prev) => !prev)
    }
  }, [activePlatformSource, setRightControlSidebarOpen])

  const activePlatformControl = useActivePlatformControl({ topbarMode, basicActiveTab, activeUrl: activeViewUrl, layout: settings.baseAppLayout,
    project: pickControlProject(activeCardProject, resolvedActiveCardProject), openPlatformControl: handleOpenPlatformControl,
    links: profiles.find((p) => p.id === activeProfileId)?.customLinks })

  const showEmbed = Boolean(
    (!hasSpecialCard || isSpecialEmbedTab) &&
    !showObserverView &&
    !showDashboard &&
    !showCosmicCard &&
    adminAuthenticated &&
    activeProfileId &&
    activeAppId &&
    !browserAuthBusy &&
    !locked &&
    !unifiedSettingsOpen &&
    !cmdkOpen &&
    !platformSettings &&
    !accountsModalOpen &&
    !showOnboarding &&
    !newProfileModalOpen &&
    !sidebarDeleteTarget &&
    !createCardOpen
  )

  const topbarMenuOpen = useTopbarMenuStore((s) => s.open || s.overlayOpen) // dropdown or any modal/drawer is open
  const isAnyOverlayModalOpen = Boolean(
    controlModalSource ||
    unifiedSettingsOpen ||
    cmdkOpen ||
    apiDrawerState.isOpen ||
    platformSettings ||
    accountsModalOpen ||
    showOnboarding ||
    showDashboardSettingsHub ||
    showAgentPromptHub ||
    showAgentWorkingHub ||
    tabObservabilityOpen ||
    newProfileModalOpen ||
    sidebarDeleteTarget ||
    createCardOpen ||
    topbarMenuOpen
  )

  useEffect(() => {
    if (isAnyOverlayModalOpen) {
      void window.api?.profiles?.setEmbedVisible?.(false)
    } else {
      const shouldBeVisible = Boolean(
        adminAuthenticated &&
        (!hasSpecialCard || isSpecialEmbedTab) &&
        !isNewTab &&
        !showObserverView &&
        !showCosmicCard &&
        !showCompanyObservability &&
        !showDashboardSettingsHub &&
        !activeHub &&
        !showDashboard &&
        !browserAuthBusy &&
        !locked &&
        (isSpecialEmbedTab ||
          (topbarMode === 'browser' && activeCustomLinkId) ||
          (topbarMode === 'card' && isCardEmbedTab(basicActiveTab)))
      )
      if (shouldBeVisible) {
        void window.api?.profiles?.setEmbedVisible?.(true)
      } else {
        void window.api?.profiles?.setEmbedVisible?.(false)
        if (topbarMode === 'card' && (!isCardEmbedTab(basicActiveTab) || (hasSpecialCard && !isSpecialEmbedTab) || showDashboard)) {
          void window.api?.profiles?.clearCardSlackEmbed?.()
        }
      }
    }
  }, [
    isAnyOverlayModalOpen,
    adminAuthenticated,
    hasSpecialCard,
    isSpecialEmbedTab,
    isNewTab,
    showObserverView,
    showCosmicCard,
    showCompanyObservability,
    showDashboardSettingsHub,
    activeHub,
    showDashboard,
    browserAuthBusy,
    locked,
    topbarMode,
    activeCustomLinkId,
    basicActiveTab
  ])

  useEffect(() => {
    if (showDashboard) {
      void window.api?.profiles?.setEmbedVisible?.(false)
      void window.api?.profiles?.clearCardSlackEmbed?.()
    }
  }, [showDashboard])

  const splitOn = Boolean(
    settings.splitViewEnabled &&
      splitSecondary &&
      activeProfileId &&
      activeAppId &&
      (splitSecondary.profileId !== activeProfileId || splitSecondary.appId !== activeAppId)
  )

  useEffect(() => {
    if (!splitOn || !activeProfileId || !activeAppId || !splitSecondary) {
      void window.api.profiles.clearSplit()
      return
    }
    const { primary, secondary } = splitBounds()
    void window.api.profiles.activateSplit(
      { profileId: activeProfileId, appId: activeAppId, bounds: primary },
      {
        profileId: splitSecondary.profileId,
        appId: splitSecondary.appId,
        bounds: secondary
      }
    )
  }, [splitOn, activeProfileId, activeAppId, splitSecondary])

  const handleAuthDockBounds = useCallback(() => {
    const bounds = viewportBounds()
    void window.api.profiles.syncChromeEmbedBounds(bounds)
  }, [])

  const handleBoundsChange = useCallback(() => {
    const bounds = viewportBounds()
    if (topbarMode === 'browser' && activeCustomLinkId) {
      void window.api.profiles.updateBounds(bounds)
    } else if (activeProfileId && activeAppId && showEmbed && !splitOn) {
      void window.api.profiles.updateBounds(bounds)
    }
  }, [topbarMode, activeCustomLinkId, activeProfileId, activeAppId, showEmbed, splitOn])

  return { setSidebarCollapsed, handleAddGoogle, handleSidebarResizeStart, handleSelectProfile, handleSelectCustomLink, handleSidebarSelectApp, handleCreateAndAuthProfile, handleCancelChrome, handleOpenWorkspace, topbarMode, setTopbarMode, isNewTab, setIsNewTab, tabs, activeTabId, isDashboardActive, activeAgentPlatform, activePlatformSource, activeConnectionStatus, activePartitionKey, activeAgentName, activeViewUrl, resolvedActiveTabTitle, activeProjectAgentSettings, handleSaveAgentPrompt, handleResetAgentPrompt, handleSelectTab, handleCloseTab, handleNewTab, handleOmniboxNavigate, handleSelectProjectFromNavbar, handleCreateCompany, allProjectsList, companyProfiles, projectsList, handleRenameProject, pinnedProjects, handleSelectPinnedProject, projectCardTabs, commandPaletteProjects, handleOpenPlatformControl, activePlatformControl, showEmbed, topbarMenuOpen, isAnyOverlayModalOpen, splitOn, handleAuthDockBounds, handleBoundsChange }
}

export type AppLayoutB = ReturnType<typeof useAppLayout>
