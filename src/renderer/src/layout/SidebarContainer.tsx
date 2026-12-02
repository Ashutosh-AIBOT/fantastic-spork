import React from 'react'
import type { AppId, Profile } from '../../../shared/types'
import type { AppSettings } from '../../../shared/ipc-contract'
import type { DashboardProject, ProjectSource } from '../../../shared/dashboard-contract'
import type { ProfileDeleteTarget, SettingsTabKey } from '../../../cards-collection/freelancer/renderer'
import { DashboardRail, XomniSidebarPanel } from '../../../cards-collection/freelancer/renderer'
import { ProfileSidebar } from '../components/ProfileSidebar'
import { WorkspaceCardRows } from '../components/workspace-card'
import { IdentityCardRows } from '../components/identity-card'
import { PlanetCardRows } from '../components/planet-card'
import { PlaceCardRows } from '../components/place-card'
import { CosmosCardRows } from '../components/cosmos-card'
import { profileKind } from '../../../shared/contracts/profiles'
import { profileHomeOf } from '../lib/profile-home-open'
import { SmartAiRows } from '../components/smart-ai'
import { XomniLogo } from '../components/XomniLogo'
import { useCreateCardUi } from '../lib/create-card-ui'
import { useSpecialCardUi } from '../lib/special-card-ui'
import { useObserverUi } from '../lib/observer-ui'
import { useDashboardStore } from '../hooks/useDashboard'
import { useProfileStore } from '../hooks/useProfiles'
import { applySidebarWidth } from '../lib/workspace-theme'
import { modKey } from '../lib/shortcut-label'
import { resolveControlSource } from './platform-control'
import { useSidebarTitle } from './sidebar-title'
import { SidebarCollapsedRail } from './SidebarCollapsedRail'

export interface SidebarLayoutGroup {
  settings: AppSettings
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>
  panelMode: 'projects' | 'xomni'
  setPanelMode: (mode: 'projects' | 'xomni') => void
  setCollapsed: (collapsed: boolean) => void
  onResizeStart: (e: React.PointerEvent<HTMLDivElement>) => void
}

export interface SidebarAuthGroup {
  email: string
  setEmail: (email: string) => void
  statusLine: string
  browserAuthBusy: boolean
  localAuthPhase: 'google' | 'slack' | null
  onAddGoogle: () => void
  onCancelGoogle: () => void
}

export interface SidebarProfileGroup {
  companyProfiles: Profile[]
  profiles: Profile[]
  activeProfileId: string | null
  activeAppId: AppId | null
  activeCustomLinkId: string | null
  unreadCounts: Record<string, number>
  onSelectProfile: (id: string | null) => void
  onSelectApp: (profileId: string, appId: AppId) => void
  onOpenWorkspace: (profileId: string, appId: AppId, teamId: string) => void
  onSelectCustomLink: (pId: string, link: any) => void
  onPinFromAvailable: (pId: string, aId: AppId, tId: string) => Promise<any>
  onUnpinWorkspace: (pId: string, aId: AppId, tId: string) => Promise<any>
  onApplyProfileUpdate: (profile: Profile) => void
}

export interface SidebarActionsGroup {
  activeCardProject: DashboardProject | null
  snapshot: any
  onSetSplitSecondary: (split: { profileId: string; appId: AppId } | null) => void
  onOpenSettings: (tab: SettingsTabKey) => void
  onSetPlatformSettings: (s: { profileId: string; appId: AppId } | null) => void
  onOpenNewProfile: () => void
  onDeleteTarget: (target: ProfileDeleteTarget | null) => void
  onOpenAccounts: () => void
  onSetToast: (msg: string | null) => void
  onSetControlModalSource: (source: ProjectSource | null) => void
  onOpenXomniFull: () => void
}

export interface SidebarContainerProps {
  layout: SidebarLayoutGroup
  auth: SidebarAuthGroup
  profiles: SidebarProfileGroup
  actions: SidebarActionsGroup
}

/** Main left sidebar shell hosting profile/card navigation, Xomni side panel, keyboard resizer, and collapsed rail. */
export function SidebarContainer({ layout, auth, profiles, actions }: SidebarContainerProps): React.JSX.Element {
  const { settings, setSettings, panelMode, setPanelMode, setCollapsed, onResizeStart } = layout
  const { activeCardProject, snapshot } = actions
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const selectedCardId = useDashboardStore((s) => s.cosmicSelectedCardId)
  const sidebarTitle = useSidebarTitle(selectedCardId)

  const handleDeleteProfile = (id: string): void => {
    const p = profiles.profiles.find((x) => x.id === id)
    if (!p) return
    const linked = (snapshot?.projects ?? [])
      .filter((proj: any) => proj.project.profileId === id)
      .map((proj: any) => ({ id: proj.project.id, name: proj.project.name || proj.project.teamName || 'Card' }))
    actions.onDeleteTarget({ id, name: p.customName || p.displayName, email: p.displayName, cards: linked })
  }

  const handleOpenInSplit = (profileId: string, appId: AppId): void => {
    if (!settings.splitViewEnabled) {
      actions.onSetToast('Enable Split view in Settings first.')
      return
    }
    actions.onSetSplitSecondary({ profileId, appId })
  }

  return (
    <>
      <div
        className={`sidebar-shell flex flex-col relative h-full shrink-0 ${settings.sidebarCollapsed ? 'is-collapsed' : ''}`}
        style={{
          width: settings.sidebarCollapsed ? 0 : settings.sidebarWidth,
          display: settings.sidebarCollapsed ? 'none' : 'flex',
          overflow: 'hidden'
        }}
      >
        {panelMode === 'projects' ? (
          <div className="flex flex-col w-full h-full overflow-hidden">
            <div className="sidebar-head-bar">
              <span className="sidebar-head-title">{sidebarTitle}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="sidebar-rail-btn"
                  onClick={() => setPanelMode('xomni')}
                  title={`Talk to Project Agent (Xomni)${activeCardProject ? ` · ${activeCardProject.name || activeCardProject.teamName}` : ''}`}
                  aria-label="Talk to Project Agent (Xomni)"
                >
                  <XomniLogo size={18} />
                </button>
                <button type="button" className="sidebar-rail-btn" onClick={() => setCollapsed(true)} title={`Collapse Sidebar (${modKey()}B)`} aria-label="Collapse Sidebar">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="9" y1="3" x2="9" y2="21" /></svg>
                </button>
              </div>
            </div>
            <div className="sidebar-panel-body">
              {specialKind === 'workspace' ? <WorkspaceCardRows />
                : specialKind === 'identity' ? <IdentityCardRows />
                : specialKind === 'planet' ? <PlanetCardRows />
                : specialKind === 'place' ? <PlaceCardRows />
                : specialKind === 'cosmos' ? <CosmosCardRows />
                : specialKind === 'profile' ? (() => {
                    const p = profiles.companyProfiles.find((x) => x.id === profiles.activeProfileId && profileKind(x) !== 'observer') ?? profiles.companyProfiles.find((x) => profileKind(x) !== 'observer') ?? profiles.companyProfiles[0] ?? null
                    const homeId = profileHomeOf(p).cardId
                    return (
                      <SmartAiRows
                        projectId={homeId}
                        selected={true}
                        active={useDashboardStore.getState().basicActiveTab}
                        onSelect={(pId, tab) => {
                          useSpecialCardUi.getState().closeSpecialCard()
                          useDashboardStore.getState().setCosmicNavigation('all', pId)
                          useDashboardStore.getState().setBasicNavigation(pId, tab)
                        }}
                      />
                    )
                  })()
                : (
                <ProfileSidebar
                  dashboardSlot={<DashboardRail />}
                  profiles={profiles.companyProfiles}
                  activeProfileId={profiles.activeProfileId}
                  activeAppId={profiles.activeAppId}
                  selectedTeamId={null}
                  email={auth.email}
                  onEmailChange={auth.setEmail}
                  googleBusy={auth.browserAuthBusy || auth.localAuthPhase === 'google'}
                  statusLine={auth.statusLine}
                  unreadCounts={profiles.unreadCounts}
                  recentWorkspaces={settings.recentWorkspaces}
                  onAddGoogle={() => void auth.onAddGoogle()}
                  onCancelGoogle={auth.onCancelGoogle}
                  onToggleSidebar={() => setCollapsed(true)}
                  onSelect={(id: string) => void profiles.onSelectProfile(id)}
                  onSelectApp={profiles.onSelectApp}
                  onDelete={handleDeleteProfile}
                  onRename={(id: string, name: string) => { void window.api.profiles.setCustomName(id, name).then(profiles.onApplyProfileUpdate) }}
                  onToggleMute={(id: string, muted: boolean) => { void window.api.profiles.setMuted(id, muted).then(profiles.onApplyProfileUpdate) }}
                  onReorder={(ids: string[]) => { void window.api.profiles.reorder(ids).then((list) => { useProfileStore.setState({ profiles: list }) }) }}
                  onOpenInSplit={handleOpenInSplit}
                  onOpenWorkspace={profiles.onOpenWorkspace}
                  syncingProfileId={null}
                  onSyncWorkspaces={() => undefined}
                  onPinFromAvailable={(pId, appId, teamId) => { void profiles.onPinFromAvailable(pId, appId, teamId) }}
                  onUnpin={(pId, appId, teamId) => { void profiles.onUnpinWorkspace(pId, appId, teamId) }}
                  onDismissError={() => {}}
                  onPlatformSettings={(pId, appId) => actions.onSetPlatformSettings({ profileId: pId, appId })}
                  onNewProject={() => { useDashboardStore.getState().openDashboard(); useCreateCardUi.getState().open('freelance') }}
                  onNewProfile={actions.onOpenNewProfile}
                  onObserver={() => useObserverUi.getState().show()}
                  onOpenAccountsSettings={() => actions.onOpenSettings('general')}
                  onOpenProfilesHub={actions.onOpenAccounts}
                  activeCustomLinkId={profiles.activeCustomLinkId}
                  onSelectCustomLink={profiles.onSelectCustomLink}
                  sidebarLook={settings.sidebarLook ?? 'new-cosmic'}
                  showLookSwitcher={settings.showLookSwitcher ?? false}
                  showRecentSection={settings.showRecentSection ?? true}
                  showGoogleEmailInputInSidebar={settings.showGoogleEmailInputInSidebar ?? true}
                  showObserverViewHeader={settings.showObserverViewHeader ?? false}
                  baseAppLayout={settings.baseAppLayout ?? 'extended'}
                  showSidebarItemActions={settings.showSidebarItemActions ?? true}
                  showSidebarProfileHideButton={settings.showSidebarProfileHideButton ?? false}
                  showSidebarProfileNavButton={settings.showSidebarProfileNavButton ?? settings.showCosmicProfileNavButtons ?? true}
                  showSidebarDashboardNavButton={settings.showSidebarDashboardNavButton ?? settings.showCosmicProfileNavButtons ?? true}
                  showCosmicProfileNavButtons={settings.showCosmicProfileNavButtons ?? true}
                  sidebarButtons={settings.sidebarButtons}
                  onLookChange={(look) => {
                    void window.api?.profiles?.setEmbedVisible?.(false)
                    void window.api?.profiles?.clearCardSlackEmbed?.()
                    void window.api.app.setSettings({ sidebarLook: look }).then(setSettings)
                  }}
                  onToast={actions.onSetToast}
                />
              )}
            </div>
          </div>
        ) : (
          <XomniSidebarPanel
            project={activeCardProject}
            onClose={() => setPanelMode('projects')}
            onToggleSidebar={() => setCollapsed(true)}
            onOpenControl={(sourceId) => {
              if (!activeCardProject) return
              const sources = activeCardProject.sources
              actions.onSetControlModalSource(resolveControlSource(sources, sourceId, 'slack') ?? sources?.[0] ?? null)
            }}
            onOpenFull={actions.onOpenXomniFull}
          />
        )}
        <div
          className="sidebar-resizer"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuemin={220}
          aria-valuemax={1400}
          aria-valuenow={settings.sidebarWidth}
          tabIndex={settings.sidebarCollapsed ? -1 : 0}
          onPointerDown={onResizeStart}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
            e.preventDefault()
            const delta = e.key === 'ArrowRight' ? 16 : -16
            const next = Math.min(Math.max(900, Math.round(window.innerWidth * 0.6)), Math.max(220, settings.sidebarWidth + delta))
            applySidebarWidth(next)
            setSettings((s) => ({ ...s, sidebarWidth: next }))
            void window.api.app.setSettings({ sidebarWidth: next })
          }}
        />
      </div>

      <SidebarCollapsedRail
        settings={settings}
        sidebarPanelMode={panelMode}
        activeCardProject={activeCardProject}
        snapshot={snapshot}
        setSidebarPanelMode={setPanelMode}
        setSidebarCollapsed={setCollapsed}
        onOpenSettings={actions.onOpenSettings}
      />
    </>
  )
}
