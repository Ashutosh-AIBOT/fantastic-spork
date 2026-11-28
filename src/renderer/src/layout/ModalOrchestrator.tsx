import React from 'react'
import type { AppSettings } from '../../../shared/ipc-contract'
import type { AppId, Profile } from '../../../shared/types'
import type { Company } from '../../../shared/company-contract'
import { CommandPalette } from '../components/CommandPalette'
import { LockOverlay } from '../components/LockOverlay'
import {
  AccountsManagementModal,
  DeleteConfirmNoticeModal,
  NewProfileModal,
  PlatformSettingsPanel,
  UnifiedSettingsModal,
  type ProfileDeleteTarget,
  type SettingsTabKey
} from '../../../cards-collection/freelancer/renderer'
import { WelcomePage } from '../components/welcome'
import { useCreateCardUi } from '../lib/create-card-ui'
import { useObserverUi } from '../lib/observer-ui'
import { useDashboardStore } from '../hooks/useDashboard'
import { HubModals, type HubModalsGroup } from './HubModals'
import {
  applySettingsChange,
  clearAllProfilesAction,
  exportProfilesJsonAction,
  importProfilesJsonAction
} from './modal-actions'

export interface ModalPaletteGroup {
  open: boolean
  setOpen: (open: boolean) => void
  projects: any[]
  setShowObserverView: (show: boolean) => void
  handleSelectProfile: (id: string | null) => Promise<void>
  handleSidebarSelectApp: (profileId: string, appId: AppId) => void
  handleOpenWorkspace: (profileId: string, appId: AppId, teamId: string) => void
}

export interface ModalSettingsGroup {
  settings: AppSettings
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>
  setSplitSecondary: (split: { profileId: string; appId: AppId } | null) => void
  unifiedOpen: boolean
  setUnifiedOpen: (open: boolean) => void
  unifiedTab: SettingsTabKey
  setUnifiedTab: (tab: SettingsTabKey) => void
  setAdminAuthenticated: (auth: boolean) => void
  platformSettings: { profileId: string; appId: AppId } | null
  setPlatformSettings: (s: { profileId: string; appId: AppId } | null) => void
  handleSelectCustomLink: (profileId: string, link: any) => Promise<void>
}

export interface ModalAccountsGroup {
  profiles: Profile[]
  companies: Company[]
  activeCompany: Company | null
  setActiveCompany?: (c: Company) => void
  setCompanies: React.Dispatch<React.SetStateAction<Company[]>>
  activeProfileId: string | null
  loadProfiles?: () => Promise<void>
  deleteProfile: (id: string, deleteCards?: boolean) => Promise<void>
  newProfileOpen: boolean
  setNewProfileOpen: (open: boolean) => void
  initialNewProfileEmail: string | null
  setInitialNewProfileEmail: (email: string | null) => void
  handleCreateAndAuthProfile: (
    displayName: string,
    targetEmail: string,
    mode?: 'under_global' | 'individual' | 'both',
    forceReauth?: boolean
  ) => Promise<void>
  accountsOpen: boolean
  setAccountsOpen: (open: boolean) => void
  sidebarDeleteTarget: ProfileDeleteTarget | null
  setSidebarDeleteTarget: (t: ProfileDeleteTarget | null) => void
}

export interface ModalLockGroup {
  locked: boolean
  unlocking: boolean
  setUnlocking: (u: boolean) => void
  setToast: (msg: string | null) => void
}

export interface ModalOrchestratorProps {
  hubs: HubModalsGroup
  palette: ModalPaletteGroup
  settingsUi: ModalSettingsGroup
  accounts: ModalAccountsGroup
  lock: ModalLockGroup
}

/** Root modal coordinator rendering hub dialogs, command palette, unified settings, onboarding, and lock screen. */
export const ModalOrchestrator: React.FC<ModalOrchestratorProps> = ({
  hubs,
  palette,
  settingsUi,
  accounts,
  lock
}) => {
  const { settings, setSettings, setSplitSecondary } = settingsUi
  const { locked } = lock
  return (
    <>
      <HubModals h={hubs} />

      <CommandPalette
        open={palette.open && !locked}
        profiles={accounts.profiles}
        projects={palette.projects}
        onClose={() => palette.setOpen(false)}
        onSelectProfile={(id) => { palette.setShowObserverView(false); void palette.handleSelectProfile(id) }}
        onSelectApp={(profileId, appId) => { palette.setShowObserverView(false); palette.handleSidebarSelectApp(profileId, appId) }}
        onOpenWorkspace={(profileId, appId, teamId) => { palette.setShowObserverView(false); palette.handleOpenWorkspace(profileId, appId, teamId) }}
        onOpenInSplit={(profileId, appId) => {
          if (!settings.splitViewEnabled) { lock.setToast('Enable Split view in Settings first.'); return }
          palette.setShowObserverView(false); setSplitSecondary({ profileId, appId })
        }}
        onSelectProject={(projectId) => {
          palette.setShowObserverView(false)
          useDashboardStore.getState().setCosmicNavigation('all', projectId)
          useDashboardStore.getState().openDashboard()
        }}
        onOpenSettings={() => {
          settingsUi.setUnifiedTab('general'); settingsUi.setUnifiedOpen(true)
          void window.api?.logs?.logAction('ui', 'info', 'Opened Settings Hub')
        }}
        onLockApp={() => { void window.api.app.lock(); void window.api?.logs?.logAction('sec', 'info', 'App locked by user command') }}
        onSyncAll={() => {
          void useDashboardStore.getState().syncNow(); lock.setToast('Syncing all project cards…')
          void window.api?.logs?.logAction('sync', 'info', 'Manual sync triggered for all projects')
        }}
        onOpenObserver={() => { useObserverUi.getState().show(); void window.api?.logs?.logAction('nav', 'info', 'Opened Observer (Workspace card Xomni)') }}
      />

      <UnifiedSettingsModal
        open={settingsUi.unifiedOpen && !locked}
        initialTab={settingsUi.unifiedTab}
        settings={settings}
        onClose={() => { settingsUi.setUnifiedOpen(false); void window.api?.logs?.logAction('ui', 'info', 'Closed Settings Hub') }}
        onChangeSettings={(patch) => applySettingsChange(patch, setSettings, setSplitSecondary)}
        onClearAllProfiles={() => clearAllProfilesAction(setSettings)}
        onExportProfiles={exportProfilesJsonAction}
        onImportProfiles={() => importProfilesJsonAction(lock.setToast)}
        onAdminLogout={() => { void window.api.app.adminLogout().then(() => { settingsUi.setAdminAuthenticated(false); void window.api.profiles.setEmbedVisible(false) }) }}
        onAddGoogleAccount={() => { settingsUi.setUnifiedOpen(false); accounts.setNewProfileOpen(true) }}
        onDeleteProfile={(id, deleteCards) => {
          void accounts.deleteProfile(id, deleteCards).then(async () => {
            setSettings(await window.api.app.getSettings())
            await useDashboardStore.getState().loadSnapshot()
          })
        }}
        onSelectProfile={(id) => { settingsUi.setUnifiedOpen(false); void palette.handleSelectProfile(id) }}
        onOpenCustomLink={(pId, link) => { settingsUi.setUnifiedOpen(false); void settingsUi.handleSelectCustomLink(pId, link) }}
      />

      <NewProfileModal
        open={accounts.newProfileOpen}
        onClose={() => { accounts.setNewProfileOpen(false); accounts.setInitialNewProfileEmail(null) }}
        onCreate={accounts.handleCreateAndAuthProfile}
        initialEmail={accounts.initialNewProfileEmail || undefined}
        showScopeSelector
      />

      {settingsUi.platformSettings ? (
        <PlatformSettingsPanel open={true} profileId={settingsUi.platformSettings.profileId} appId={settingsUi.platformSettings.appId} onClose={() => settingsUi.setPlatformSettings(null)} />
      ) : null}

      {accounts.accountsOpen ? (
        <AccountsManagementModal
          open={true}
          onClose={() => accounts.setAccountsOpen(false)}
          onNewProject={() => { accounts.setAccountsOpen(false); useDashboardStore.getState().openDashboard(); useCreateCardUi.getState().open('freelance') }}
          onNewProfile={() => { accounts.setAccountsOpen(false); accounts.setNewProfileOpen(true) }}
          onSelectProfile={(id) => void palette.handleSelectProfile(id)}
          onOpenCustomLink={(pId, link) => void settingsUi.handleSelectCustomLink(pId, link)}
          onOpenObserver={() => { accounts.setAccountsOpen(false); useObserverUi.getState().show() }}
          company={accounts.activeCompany}
          companies={accounts.companies}
        />
      ) : null}

      <DeleteConfirmNoticeModal
        open={Boolean(accounts.sidebarDeleteTarget)}
        onClose={() => accounts.setSidebarDeleteTarget(null)}
        target={accounts.sidebarDeleteTarget ? { type: 'profile', profile: accounts.sidebarDeleteTarget } : null}
        onConfirmProfileDelete={async (profileId, deleteCards) => {
          await accounts.deleteProfile(profileId, deleteCards)
          setSettings(await window.api.app.getSettings())
          await useDashboardStore.getState().loadSnapshot()
          accounts.setSidebarDeleteTarget(null)
        }}
      />

      {!locked ? (
        <WelcomePage
          companies={accounts.companies}
          profiles={accounts.profiles}
          activeCompany={accounts.activeCompany}
          activeProfileId={accounts.activeProfileId}
          setActiveCompany={accounts.setActiveCompany ?? (() => {})}
          setCompanies={accounts.setCompanies}
          handleCreateAndAuthProfile={accounts.handleCreateAndAuthProfile}
          loadProfiles={accounts.loadProfiles || (async () => {})}
          setToast={lock.setToast}
        />
      ) : null}

      {locked ? (
        <LockOverlay unlocking={lock.unlocking} onUnlock={() => { lock.setUnlocking(true); void window.api.app.unlock().finally(() => lock.setUnlocking(false)) }} />
      ) : null}
    </>
  )
}
