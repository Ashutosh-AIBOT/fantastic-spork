// First half of the app's state: dialogs, settings, profiles, unlock.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { AppSettings } from '../../../shared/ipc-contract'
import { DEFAULT_APP_SETTINGS } from '../../../shared/ipc-contract'
import type { AppId } from '../../../shared/types'
import { useDashboardStore } from '../hooks/useDashboard'
import type { ProfileDeleteTarget } from '../components/dashboard/DeleteConfirmNoticeModal'
import type { SettingsTabKey } from '../components/dashboard/UnifiedSettingsModal'
import type { DashboardProject, ProfileHub, ProjectSource } from '../../../shared/dashboard-contract'
import type { Company } from '../../../shared/company-contract'
import { useProfileStore } from '../hooks/useProfiles'
import { applyAppBrandTheme, applyDocumentTheme, applySidebarDensity, applySidebarWidth, resetWorkspaceTheme } from '../lib/workspace-theme'
import { useAppBootstrap } from '../layout/useAppBootstrap'


export function useAppState() {
  const [email, setEmail] = useState('')
  const [localAuthPhase, setLocalAuthPhase] = useState<'google' | 'slack' | null>(null)
  const [statusLine, setStatusLine] = useState(
    'Enter Google email → Continue. Slack / Teams / WhatsApp open from the sidebar.'
  )
  const [cmdkOpen, setCmdkOpen] = useState(false)
  const [showObserverView, setShowObserverView] = useState(false)
  const [sidebarDeleteTarget, setSidebarDeleteTarget] = useState<ProfileDeleteTarget | null>(null)
  const [unifiedSettingsOpen, setUnifiedSettingsOpen] = useState(false)
  const [unifiedSettingsTab, setUnifiedSettingsTab] = useState<SettingsTabKey>('general')
  const [platformSettings, setPlatformSettings] = useState<{
    profileId: string
    appId: AppId
  } | null>(null)
  const [addPlatformOpen, setAddPlatformOpen] = useState(false)
  const [newProfileModalOpen, setNewProfileModalOpen] = useState(false)
  const [initialNewProfileEmail, setInitialNewProfileEmail] = useState<string | null>(null)
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false)
  const [accountsModalOpen, setAccountsModalOpen] = useState(false)
  const [cardPickerOpen, setCardPickerOpen] = useState(false)
  const [cardAddProject, setCardAddProject] = useState<DashboardProject | null>(null)
  const [activeCustomLinkId, setActiveCustomLinkId] = useState<string | null>(null)
  const [controlModalSource, setControlModalSource] = useState<ProjectSource | null>(null)
  const [showProjectCardLogsModal, setShowProjectCardLogsModal] = useState(false)
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS)
  const [locked, setLocked] = useState(false)
  const [unlocking, setUnlocking] = useState(false)
  const [adminReady, setAdminReady] = useState(false)
  const [adminAuthenticated, setAdminAuthenticated] = useState(false)
  const [adminConfigured, setAdminConfigured] = useState(true)
  const [adminEnvPathHint, setAdminEnvPathHint] = useState(
    '~/Library/Application Support/slack-dashboard/.env'
  )
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({})
  const [toast, setToastState] = useState<string | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(
    () => localStorage.getItem('onboardingDone') !== '1'
  )
  const [splitSecondary, setSplitSecondary] = useState<{
    profileId: string
    appId: AppId
  } | null>(null)
  const lastAppByProfile = useRef<Record<string, AppId>>({})
  const sidebarCollapsedRef = useRef(settings.sidebarCollapsed)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Cosmic Browser Top Omnibox, Scope, and Drawer States
  const [companies, setCompanies] = useState<Company[]>([])
  const [activeCompany, setActiveCompany] = useState<Company | null>(null)
  const [sidebarPanelMode, setSidebarPanelMode] = useState<'projects' | 'xomni'>('projects')
  const [showCompanyObservability, setShowCompanyObservability] = useState(false)
  const [showDashboardSettingsHub, setShowDashboardSettingsHub] = useState(false)
  const [showProjectSettingsModal, setShowProjectSettingsModal] = useState(false)
  const [showAgentPromptHub, setShowAgentPromptHub] = useState(false)
  const [showAgentWorkingHub, setShowAgentWorkingHub] = useState(false)
  const [tabObservabilityOpen, setTabObservabilityOpen] = useState(false)
  const [tabObservabilityTab, setTabObservabilityTab] = useState<'apis' | 'storage' | 'security'>('apis')
  const [observabilityScope, setObservabilityScope] = useState<'tab' | 'project'>('project')
  const [activeHub, setActiveHub] = useState<ProfileHub | null>(null)
  const [createCardModalOpen, setCreateCardModalOpen] = useState(false)
  const [apiDrawerState, setApiDrawerState] = useState<{
    isOpen: boolean
    tab: 'apis' | 'logs' | 'auth'
    partitionKey?: string
  }>({ isOpen: false, tab: 'apis' })

  const {
    profiles,
    activeProfileId,
    activeAppId,
    loadProfiles,
    deleteProfile,
    clearStuckAuth,
    activateProfile,
    selectApp,
    openWorkspace,
    pinFromAvailable,
    unpinWorkspace,
    applyProfileUpdate,
    applySessionStatus
  } = useProfileStore(
    useShallow((s) => ({
      profiles: s.profiles,
      activeProfileId: s.activeProfileId,
      activeAppId: s.activeAppId,
      loadProfiles: s.loadProfiles,
      deleteProfile: s.deleteProfile,
      clearStuckAuth: s.clearStuckAuth,
      activateProfile: s.activateProfile,
      selectApp: s.selectApp,
      openWorkspace: s.openWorkspace,
      pinFromAvailable: s.pinFromAvailable,
      unpinWorkspace: s.unpinWorkspace,
      applyProfileUpdate: s.applyProfileUpdate,
      applySessionStatus: s.applySessionStatus
    }))
  )

  const refreshSettings = useCallback(async () => {
    const s = await window.api.app.getSettings()
    setSettings(s)
    applyDocumentTheme(s.theme)
    applySidebarDensity(s.sidebarDensity)
    applySidebarWidth(s.sidebarWidth)
  }, [])

  const showToast = useCallback((message: string | null, ms = 4500): void => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
    setToastState(message)
    if (message) {
      void window.api?.logs?.logAction('ui', 'info', `Notification: ${message}`)
      toastTimerRef.current = setTimeout(() => {
        toastTimerRef.current = null
        setToastState(null)
      }, ms)
    }
  }, [])

  const setToast = showToast

  useAppBootstrap({
    adminAuthenticated,
    setAdminConfigured,
    setAdminAuthenticated,
    setAdminEnvPathHint,
    setAdminReady,
    setCompanies,
    setActiveCompany,
    setApiDrawerState,
    settings,
    setSettings,
    applySessionStatus,
    applyProfileUpdate,
    activateProfile,
    selectApp,
    setStatusLine,
    lastAppByProfile,
    setUnreadCounts,
    setLocked,
    showToast,
    openWorkspace,
    loadProfiles,
    clearStuckAuth,
    refreshSettings
  })

  useEffect(() => {
    sidebarCollapsedRef.current = settings.sidebarCollapsed
  }, [settings.sidebarCollapsed])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!activeAppId) {
      resetWorkspaceTheme()
      return
    }
    applyAppBrandTheme(activeAppId)
  }, [activeAppId])

  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? null
  const googleSigningIn = activeProfile?.googleAuthStatus === 'signing-in'
  const slackSigningIn = activeProfile?.apps.slack.sessionStatus === 'signing-in-slack'
  const whatsappSigningIn = activeProfile?.apps.whatsapp.sessionStatus === 'signing-in'

  const authPhase: any = googleSigningIn
    ? 'google'
    : slackSigningIn
      ? 'slack'
      : localAuthPhase

  const browserAuthBusy = authPhase === 'google' || authPhase === 'slack'
  const cosmicLevel1 = useDashboardStore((s) => s.cosmicLevel1)
  const cosmicSelectedCardId = useDashboardStore((s) => s.cosmicSelectedCardId)
  const snapshot = useDashboardStore((s) => s.snapshot)
  const basicActiveTab = useDashboardStore((s) => s.basicActiveTab)
  const splitMode = useDashboardStore((s) => s.splitMode)
  const dashboardOpen = useDashboardStore((s) => s.dashboardOpen)
  const rightControlSidebarOpen = useDashboardStore((s) => s.rightControlSidebarOpen)
  const setRightControlSidebarOpen = useDashboardStore((s) => s.setRightControlSidebarOpen)

  const isCosmicActive = settings.sidebarLook === 'new-cosmic'
  const isMinimalActive = settings.sidebarLook === 'minimal'
  const isBasicActive = settings.sidebarLook === 'basic'
  const isCosmicOrMinimal = isCosmicActive || isMinimalActive || isBasicActive
  const showCosmicCard = Boolean(isCosmicOrMinimal && cosmicSelectedCardId && !browserAuthBusy)
  const isCosmicProfileActive = Boolean(
    isCosmicActive && cosmicLevel1 && cosmicLevel1 !== 'all' && cosmicLevel1 !== 'global'
  )
  const showDashboard =
    Boolean(
      (dashboardOpen ||
        (isCosmicOrMinimal &&
          !cosmicSelectedCardId &&
          (cosmicLevel1 === 'all' ||
            cosmicLevel1 === 'global' ||
            isMinimalActive ||
            isBasicActive ||
            isCosmicProfileActive))) &&
      !browserAuthBusy &&
      !showCosmicCard
    )

  const activeCardProject = useMemo(() => {
    if (!snapshot || !cosmicSelectedCardId) return null
    const found = (snapshot.projects.find((p) => p.project.id === cosmicSelectedCardId)?.project ?? null) as DashboardProject | null
    if (!found) return null
    if (activeCompany) {
      const firstCompanyId = companies[0]?.id
      if (found.companyId ? found.companyId !== activeCompany.id : activeCompany.id !== firstCompanyId) {
        return null
      }
    }
    return found
  }, [snapshot, cosmicSelectedCardId, activeCompany, companies])

  const resolvedActiveCardProject = useMemo(() => {
    if (activeCardProject) return activeCardProject
    if (snapshot?.projects && snapshot.projects.length > 0) {
      return (snapshot.projects[0].project as DashboardProject) || null
    }
    return null
  }, [activeCardProject, snapshot?.projects])

  return { profiles, activeProfileId, activeAppId, loadProfiles, deleteProfile, clearStuckAuth, activateProfile, selectApp, openWorkspace, pinFromAvailable, unpinWorkspace, applyProfileUpdate, applySessionStatus, email, setEmail, localAuthPhase, setLocalAuthPhase, statusLine, setStatusLine, cmdkOpen, setCmdkOpen, showObserverView, setShowObserverView, sidebarDeleteTarget, setSidebarDeleteTarget, unifiedSettingsOpen, setUnifiedSettingsOpen, unifiedSettingsTab, setUnifiedSettingsTab, platformSettings, setPlatformSettings, addPlatformOpen, setAddPlatformOpen, newProfileModalOpen, setNewProfileModalOpen, initialNewProfileEmail, setInitialNewProfileEmail, newProjectModalOpen, setNewProjectModalOpen, accountsModalOpen, setAccountsModalOpen, cardPickerOpen, setCardPickerOpen, cardAddProject, setCardAddProject, activeCustomLinkId, setActiveCustomLinkId, controlModalSource, setControlModalSource, showProjectCardLogsModal, setShowProjectCardLogsModal, settings, setSettings, locked, setLocked, unlocking, setUnlocking, adminReady, setAdminReady, adminAuthenticated, setAdminAuthenticated, adminConfigured, setAdminConfigured, adminEnvPathHint, setAdminEnvPathHint, unreadCounts, setUnreadCounts, toast, setToastState, showOnboarding, setShowOnboarding, splitSecondary, setSplitSecondary, companies, setCompanies, activeCompany, setActiveCompany, sidebarPanelMode, setSidebarPanelMode, showCompanyObservability, setShowCompanyObservability, showDashboardSettingsHub, setShowDashboardSettingsHub, showProjectSettingsModal, setShowProjectSettingsModal, showAgentPromptHub, setShowAgentPromptHub, showAgentWorkingHub, setShowAgentWorkingHub, tabObservabilityOpen, setTabObservabilityOpen, tabObservabilityTab, setTabObservabilityTab, observabilityScope, setObservabilityScope, activeHub, setActiveHub, createCardModalOpen, setCreateCardModalOpen, apiDrawerState, setApiDrawerState, lastAppByProfile, sidebarCollapsedRef, toastTimerRef, refreshSettings, showToast, setToast, activeProfile, googleSigningIn, slackSigningIn, whatsappSigningIn, authPhase, browserAuthBusy, cosmicLevel1, cosmicSelectedCardId, snapshot, basicActiveTab, splitMode, dashboardOpen, rightControlSidebarOpen, setRightControlSidebarOpen, isCosmicActive, isMinimalActive, isBasicActive, isCosmicOrMinimal, showCosmicCard, isCosmicProfileActive, showDashboard, activeCardProject, resolvedActiveCardProject }
}

export type AppStateA = ReturnType<typeof useAppState>
