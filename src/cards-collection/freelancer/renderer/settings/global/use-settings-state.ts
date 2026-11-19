// All state and handlers of the Global Settings modal. Tabs read what they need from this one object.
import { useState, useEffect, useCallback } from 'react'
import type { AppSettings } from '../../../../../shared/ipc-contract'
import type { DashboardGlobalConfig } from '../../../../../shared/dashboard-contract'
import { CustomLink, Profile } from '../../../../../shared/types'
import { useProfileStore } from '../../../../../renderer/src/hooks/useProfiles'
import { useDashboardStore } from '../../../../../renderer/src/hooks/useDashboard'
import { type ProfileDeleteTarget } from '../../DeleteConfirmNoticeModal'
import { GLOBAL_NAV_ITEMS, type SettingsTabKey } from '../../global-settings-nav'
export type { SettingsTabKey }

export interface UnifiedSettingsModalProps {
  open: boolean
  initialTab?: SettingsTabKey
  settings: AppSettings
  onClose: () => void
  onChangeSettings: (patch: Partial<AppSettings>) => void
  onClearAllProfiles: () => void
  onExportProfiles: () => void
  onImportProfiles: () => void
  onAdminLogout: () => void
  onAddGoogleAccount?: () => void
  onDeleteProfile?: (profileId: string, deleteCards?: boolean) => void
  onSelectProfile?: (profileId: string) => void
  onOpenCustomLink?: (profileId: string, link: CustomLink) => void
}

export function useSettingsState(props: UnifiedSettingsModalProps) {
  const { open, initialTab = 'general', settings, onClose, onChangeSettings, onClearAllProfiles, onExportProfiles, onImportProfiles, onAdminLogout, onAddGoogleAccount, onDeleteProfile } = props
  const [activeTab, setActiveTab] = useState<SettingsTabKey>(initialTab)
  const [globalConfig, setGlobalConfig] = useState<DashboardGlobalConfig | null>(null)
  const [isAdvanceMode, setIsAdvanceMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('orbit:settings-advance-mode') === 'true'
    } catch {
      return false
    }
  })

  // Accounts state
  const profiles = useProfileStore((s) => s.profiles)
  const snapshot = useDashboardStore((s) => s.snapshot)
  const [deleteProfileTarget, setDeleteProfileTarget] = useState<ProfileDeleteTarget | null>(null)
  const [addingLinkForProfileId, setAddingLinkForProfileId] = useState<string | null>(null)
  const [customName, setCustomName] = useState('')
  const [customUrl, setCustomUrl] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      if (initialTab !== 'general' && initialTab !== 'dashboard' && initialTab !== 'advance') {
        setIsAdvanceMode(true)
      }
      setActiveTab(initialTab)
    }
  }, [open, initialTab])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    const load = (): void => {
      void window.api.dashboard
        .getGlobalConfig()
        .then((next) => {
          if (!cancelled) setGlobalConfig(next)
        })
        .catch(() => undefined)
    }
    load()
    const off = window.api.dashboard.onConfigChanged((next) => {
      if (!cancelled) setGlobalConfig(next)
    })
    return () => {
      cancelled = true
      off()
    }
  }, [open])

  const handleToggleSidebarVisibility = useCallback(async (profile: Profile) => {
    try {
      const nextHidden = !profile.hiddenInSidebar
      const updated = await window.api.profiles.setHiddenInSidebar(profile.id, nextHidden)
      useProfileStore.setState((prev) => ({
        profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
      }))
    } catch (err) {
      console.error('Failed to toggle profile sidebar visibility', err)
    }
  }, [])

  const handleToggleLinkVisibility = useCallback(async (profileId: string, link: CustomLink) => {
    try {
      const nextHidden = !link.hiddenInSidebar
      const updated = await window.api.profiles.setLinkHiddenInSidebar(profileId, link.id, nextHidden)
      useProfileStore.setState((prev) => ({
        profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
      }))
    } catch (err) {
      console.error('Failed to toggle link sidebar visibility', err)
    }
  }, [])

  const handleRemoveCustomLink = useCallback(async (profileId: string, linkId: string) => {
    try {
      const updated = await window.api.profiles.removeCustomLink(profileId, linkId)
      useProfileStore.setState((prev) => ({
        profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
      }))
    } catch (err) {
      console.error('Failed to remove custom link', err)
    }
  }, [])

  const handleAddCustomLink = async (profileId: string): Promise<void> => {
    if (!customUrl.trim()) return
    setErrorMsg(null)
    try {
      const finalName = customName.trim() || customUrl.trim()
      const updated = await window.api.profiles.addCustomLink(profileId, {
        name: finalName,
        url: customUrl.trim()
      })
      useProfileStore.setState((prev) => ({
        profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
      }))
      setAddingLinkForProfileId(null)
      setCustomName('')
      setCustomUrl('')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add custom app')
    }
  }


  const nvidiaStatus = globalConfig
    ? globalConfig.nvidia.status === 'ok'
      ? 'Connected'
      : globalConfig.nvidia.configured
        ? 'Saved, not verified'
        : 'Not configured'
    : 'Checking…'

  const allNavItems = GLOBAL_NAV_ITEMS

  const visibleNavItems = isAdvanceMode
    ? allNavItems
    : allNavItems.filter(
        (item) => item.key === 'general' || item.key === 'dashboard' || item.key === 'advance' || item.key === 'card-defaults' || item.key === 'domain-scrapers'
      )

  return { open, settings, onClose, onChangeSettings, onClearAllProfiles, onExportProfiles, onImportProfiles, onAdminLogout, onAddGoogleAccount, onDeleteProfile, activeTab, setActiveTab, globalConfig, setGlobalConfig, isAdvanceMode, setIsAdvanceMode, profiles, snapshot, deleteProfileTarget, setDeleteProfileTarget, addingLinkForProfileId, setAddingLinkForProfileId, customName, setCustomName, customUrl, setCustomUrl, errorMsg, setErrorMsg, handleToggleSidebarVisibility, handleToggleLinkVisibility, handleRemoveCustomLink, handleAddCustomLink, nvidiaStatus, allNavItems, visibleNavItems }
}

export type SettingsCtx = ReturnType<typeof useSettingsState>
