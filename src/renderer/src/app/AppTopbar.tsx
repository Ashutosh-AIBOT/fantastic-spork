import { useEffect } from 'react'
import { useOpenCard } from '../lib/open-card'
import { useProfileHomeOpen } from '../lib/profile-home-open'
import { useCreateCardUi } from '../lib/create-card-ui'
import { useObservatory } from '../lib/cosmos'
import { useObserverUi } from '../lib/observer-ui'
import { useDashboardStore } from '../hooks/useDashboard'
import { OmniboxBar } from '../components/browser/OmniboxBar'
import { viewportBounds } from '../layout/AppGeometry'
import { pickControlProject, splitAvailableFor } from '../layout/platform-control'

import type { AppCtx } from './use-app'
import { cardLabel } from '../../../shared/card-label'
import { profilesOfCompany } from '../../../shared/company-scope'
import { profileKind } from '../../../shared/contracts/profiles'

export function AppTopbar({ c }: { c: AppCtx }): React.JSX.Element | null {
  const { profiles, activeProfileId, activeAppId, setUnifiedSettingsOpen, setNewProfileModalOpen, setAccountsModalOpen, activeCustomLinkId, settings, setSettings, splitSecondary, companies, activeCompany, setActiveCompany, setShowCompanyObservability, setActiveHub, setToast, activeProfile, basicActiveTab, splitMode, rightControlSidebarOpen, setRightControlSidebarOpen, activeCardProject, resolvedActiveCardProject, setSidebarCollapsed, handleSelectProfile, topbarMode, setIsNewTab, tabs, activeTabId, activeViewUrl, handleSelectTab, handleCloseTab, handleNewTab, handleOmniboxNavigate, handleSelectProjectFromNavbar, handleCreateCompany, allProjectsList, companyProfiles, handleRenameProject, pinnedProjects, handleSelectPinnedProject, projectCardTabs, showEmbed, splitOn } = c
  useProfileHomeOpen()
  useEffect(() => { useOpenCard.getState().setHandler(handleSelectProjectFromNavbar) }, [handleSelectProjectFromNavbar]) // other screens open a card through the same handler as the card selector
  const system = useObservatory((s) => s.view) === 'system' // the system's profiles and cards are made by the system: nothing to add, and no Observer or accounts of your own
  return (
    <>
      <OmniboxBar
        currentUrl={activeViewUrl}
        isSocialChat={
          Boolean(
            (topbarMode === 'card' &&
              (basicActiveTab?.startsWith('m:social:') ||
                basicActiveTab?.startsWith('social:') ||
                basicActiveTab?.startsWith('c:social:'))) ||
              activeViewUrl?.includes('cosmic://social')
          )
        }
        activeCompany={activeCompany}
        companies={companies}
        activeProfile={activeProfile}
        profiles={companyProfiles}
        tabs={tabs}
        activeTabId={activeTabId}
        activeProjectName={activeCardProject ? cardLabel(activeCardProject) || null : null}
        activeProjectId={activeCardProject?.id || null}
        allProjects={allProjectsList}
        onSelectProject={handleSelectProjectFromNavbar}
        cardTabs={projectCardTabs}
        activeMode={topbarMode}
        sidebarCollapsed={settings.sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed(!settings.sidebarCollapsed)}
        onSelectTab={handleSelectTab}
        onCloseTab={handleCloseTab}
        onNewTab={handleNewTab}
        onNavigate={handleOmniboxNavigate}
        onGoBack={() => {
          const targetProfileId = activeProfileId || profiles[0]?.id || 'default'
          if (topbarMode === 'browser' && activeCustomLinkId) {
            void window.api?.profiles?.navigateCustomLink?.(targetProfileId, activeCustomLinkId, 'back')
          }
        }}
        onGoForward={() => {
          const targetProfileId = activeProfileId || profiles[0]?.id || 'default'
          if (topbarMode === 'browser' && activeCustomLinkId) {
            void window.api?.profiles?.navigateCustomLink?.(targetProfileId, activeCustomLinkId, 'forward')
          }
        }}
        onReload={() => {
          const targetProfileId = activeProfileId || profiles[0]?.id || 'default'
          if (topbarMode === 'browser' && activeCustomLinkId) {
            void window.api?.profiles?.reloadCustomLink?.(targetProfileId, activeCustomLinkId)
          } else if (activeAppId) {
            void window.api?.profiles?.reloadCardEmbed?.()
          }
        }}
        onSelectCompany={(c) => {
          setActiveCompany(c)
          // A workspace opens on its Observer, one page about the whole workspace; All Profiles or a profile then shows the cards. (The old profile belonged to another workspace and its list was empty.)
          const observer = profilesOfCompany(c, companies, profiles).find((p) => profileKind(p) === 'observer')
          void handleSelectProfile(observer ? observer.id : null)
          if (observer) useObserverUi.getState().show(); else useObserverUi.getState().hide()
          setToast(`Switched working space to ${c.name}`)
        }}
        onCreateCompany={handleCreateCompany}
        onSelectProfile={(p) => {
          void handleSelectProfile(p ? p.id : null)
        }}
        rightSidebarOpen={rightControlSidebarOpen}
        onToggleRightSidebar={() => {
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
        onToggleFullScreen={() => {
          const e = new KeyboardEvent('keydown', { key: 'b', ctrlKey: true })
          window.dispatchEvent(e)
        }}
        onOpenObservability={() => {
          setShowCompanyObservability(true)
          setIsNewTab(false)
          setActiveHub(null)
          void window.api?.profiles?.setEmbedVisible?.(false)
        }}
        onOpenAddProfile={system ? undefined : () => setNewProfileModalOpen(true)}
        onOpenSettings={() => setUnifiedSettingsOpen(true)}
        sidebarLook={settings.sidebarLook ?? 'basic'}
        showLookSwitcher={settings.showLookSwitcher ?? false}
        onSelectLook={(lk) => {
          void window.api.app.setSettings({ sidebarLook: lk }).then(setSettings)
        }}
        pinnedProjects={pinnedProjects}
        onSelectPinnedProject={handleSelectPinnedProject}
        sidebarButtons={settings.sidebarButtons}
        onNewProject={system ? undefined : () => {
          useDashboardStore.getState().openDashboard()
          useCreateCardUi.getState().open('freelance')
        }}
        onObserver={() => useObserverUi.getState().show()}
        onOpenProfilesHub={() => setAccountsModalOpen(true)}
        showProjectCards={(settings as any).showProjectCards ?? true}
        onRenameProject={handleRenameProject}
        splitMode={splitMode}
        onCycleSplitMode={() => {
          const nextMode = splitMode === 'normal' ? 'split' : splitMode === 'split' ? 'agent' : 'normal'
          useDashboardStore.getState().setSplitMode(nextMode)
        }}
        splitAvailable={splitAvailableFor(topbarMode, Boolean(pickControlProject(activeCardProject, resolvedActiveCardProject)), Boolean(splitSecondary))}
      />
    </>
  )
}
