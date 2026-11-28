import { useEffect } from 'react'
import { cardLabel } from '../../../shared/card-label'
import { profilesOfCompany } from '../../../shared/company-scope'
import { profileKind } from '../../../shared/contracts/profiles'
import type { OmniboxBarProps } from '../components/browser/OmniboxBar'
import { useDashboardStore } from '../hooks/useDashboard'
import { viewportBounds } from '../layout/AppGeometry'
import { pickControlProject, splitAvailableFor } from '../layout/platform-control'
import { useObservatory } from '../lib/cosmos'
import { useCreateCardUi } from '../lib/create-card-ui'
import { useObserverUi } from '../lib/observer-ui'
import { useOpenCard } from '../lib/open-card'
import { useProfileHomeOpen } from '../lib/profile-home-open'
import type { AppCtx } from './use-app'

/** Maps application shell context into a cohesive OmniboxBarProps adapter, encapsulating IPC embed/bounds/navigation side effects. */
export function useTopbarAdapter(c: AppCtx): OmniboxBarProps {
  const {
    profiles, activeProfileId, activeAppId, setUnifiedSettingsOpen, setNewProfileModalOpen, setAccountsModalOpen,
    activeCustomLinkId, settings, setSettings, splitSecondary, companies, activeCompany, setActiveCompany,
    setShowCompanyObservability, setActiveHub, setToast, activeProfile, basicActiveTab, splitMode,
    rightControlSidebarOpen, setRightControlSidebarOpen, activeCardProject, resolvedActiveCardProject,
    setSidebarCollapsed, handleSelectProfile, topbarMode, setIsNewTab, tabs, activeTabId, activeViewUrl,
    handleSelectTab, handleCloseTab, handleNewTab, handleOmniboxNavigate, handleSelectProjectFromNavbar,
    handleCreateCompany, allProjectsList, companyProfiles, handleRenameProject, pinnedProjects,
    handleSelectPinnedProject, projectCardTabs, showEmbed, splitOn
  } = c

  useProfileHomeOpen()
  useEffect(() => {
    useOpenCard.getState().setHandler(handleSelectProjectFromNavbar)
  }, [handleSelectProjectFromNavbar])

  const system = useObservatory((s) => s.view) === 'system'
  const targetProfileId = activeProfileId || profiles[0]?.id || 'default'

  return {
    currentUrl: activeViewUrl,
    isSocialChat: Boolean(
      (topbarMode === 'card' &&
        (basicActiveTab?.startsWith('m:social:') ||
          basicActiveTab?.startsWith('social:') ||
          basicActiveTab?.startsWith('c:social:'))) ||
        activeViewUrl?.includes('cosmic://social')
    ),
    activeCompany,
    companies,
    activeProfile,
    profiles: companyProfiles,
    tabs,
    activeTabId,
    activeProjectName: activeCardProject ? cardLabel(activeCardProject) || null : null,
    activeProjectId: activeCardProject?.id || null,
    allProjects: allProjectsList,
    onSelectProject: handleSelectProjectFromNavbar,
    cardTabs: projectCardTabs,
    activeMode: topbarMode,
    sidebarCollapsed: settings.sidebarCollapsed,
    onToggleSidebar: () => setSidebarCollapsed(!settings.sidebarCollapsed),
    onSelectTab: handleSelectTab,
    onCloseTab: handleCloseTab,
    onNewTab: handleNewTab,
    onNavigate: handleOmniboxNavigate,
    onGoBack: () => {
      if (topbarMode === 'browser' && activeCustomLinkId) {
        void window.api?.profiles?.navigateCustomLink?.(targetProfileId, activeCustomLinkId, 'back')
      }
    },
    onGoForward: () => {
      if (topbarMode === 'browser' && activeCustomLinkId) {
        void window.api?.profiles?.navigateCustomLink?.(targetProfileId, activeCustomLinkId, 'forward')
      }
    },
    onReload: () => {
      if (topbarMode === 'browser' && activeCustomLinkId) {
        void window.api?.profiles?.reloadCustomLink?.(targetProfileId, activeCustomLinkId)
      } else if (activeAppId) {
        void window.api?.profiles?.reloadCardEmbed?.()
      }
    },
    onSelectCompany: (company) => {
      setActiveCompany(company)
      const observer = profilesOfCompany(company, companies, profiles).find((p) => profileKind(p) === 'observer')
      void handleSelectProfile(observer ? observer.id : null)
      if (observer) useObserverUi.getState().show()
      else useObserverUi.getState().hide()
      setToast(`Switched working space to ${company.name}`)
    },
    onCreateCompany: handleCreateCompany,
    onSelectProfile: (p) => {
      void handleSelectProfile(p ? p.id : null)
    },
    rightSidebarOpen: rightControlSidebarOpen,
    onToggleRightSidebar: () => {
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
    },
    onToggleFullScreen: () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', ctrlKey: true }))
    },
    onOpenObservability: () => {
      setShowCompanyObservability(true)
      setIsNewTab(false)
      setActiveHub(null)
      void window.api?.profiles?.setEmbedVisible?.(false)
    },
    onOpenAddProfile: system ? undefined : () => setNewProfileModalOpen(true),
    onOpenSettings: () => setUnifiedSettingsOpen(true),
    sidebarLook: settings.sidebarLook ?? 'basic',
    showLookSwitcher: settings.showLookSwitcher ?? false,
    onSelectLook: (lk) => {
      void window.api.app.setSettings({ sidebarLook: lk }).then(setSettings)
    },
    pinnedProjects,
    onSelectPinnedProject: handleSelectPinnedProject,
    sidebarButtons: settings.sidebarButtons,
    onNewProject: system
      ? undefined
      : () => {
          useDashboardStore.getState().openDashboard()
          useCreateCardUi.getState().open('freelance')
        },
    onObserver: () => useObserverUi.getState().show(),
    onOpenProfilesHub: () => setAccountsModalOpen(true),
    showProjectCards: (settings as { showProjectCards?: boolean }).showProjectCards ?? true,
    onRenameProject: handleRenameProject,
    splitMode,
    onCycleSplitMode: () => {
      const nextMode = splitMode === 'normal' ? 'split' : splitMode === 'split' ? 'agent' : 'normal'
      useDashboardStore.getState().setSplitMode(nextMode)
    },
    splitAvailable: splitAvailableFor(
      topbarMode,
      Boolean(pickControlProject(activeCardProject, resolvedActiveCardProject)),
      Boolean(splitSecondary)
    )
  }
}
