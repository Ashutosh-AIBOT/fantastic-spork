// State and derived values of the profile sidebar. The blocks only draw.
import { useMemo, useState } from 'react'
import { useDashboardStore } from '../../hooks/useDashboard'
import type { AppId } from '../../../../shared/types'
import { APP_IDS } from '../../../../shared/types'
import { unreadKey } from '../../lib/unread-badge'
import { getBaseLayoutItems } from '../../../../shared/base-app-presets'

import type { ProfileSidebarProps } from './props'

export function useProfileSidebar({
  profiles,
  activeProfileId,
  activeAppId,
  selectedTeamId,
  email,
  onEmailChange,
  googleBusy,
  unreadCounts,
  recentWorkspaces,
  onAddGoogle,
  onCancelGoogle,
  onSelect,
  onSelectApp,
  onDelete,
  onRename,
  onToggleMute,
  onReorder,
  onOpenInSplit,
  onOpenWorkspace,
  onPinFromAvailable,
  onUnpin,
  onAddPlatform,
  onNewProject,
  onNewProfile,
  onObserver,
  onOpenAccountsSettings,
  onOpenProfilesHub,
  activeCustomLinkId,
  onSelectCustomLink,
  dashboardSlot,
  sidebarLook: propSidebarLook,
  showRecentSection = true,
  showGoogleEmailInputInSidebar = true,
  showObserverViewHeader = false,
  baseAppLayout = 'extended',
  showSidebarItemActions = true,
  showSidebarProfileHideButton = false,
  showSidebarProfileNavButton,
  showSidebarDashboardNavButton,
  showCosmicProfileNavButtons = true,
  sidebarButtons = {
    addWebsite: false,
    newProject: false,
    newProfile: false,
    observer: false,
    profilesHub: false
  },
  onToast
}: ProfileSidebarProps) {
  const activeLook = propSidebarLook ?? 'basic'
  const cosmicLevel1 = useDashboardStore((s) => s.cosmicLevel1)
  const isCosmicManagedMiddle =
    activeLook === 'minimal' ||
    activeLook === 'basic' ||
    (activeLook === 'new-cosmic' && cosmicLevel1 !== 'global')
  const [profileExpanded, setProfileExpanded] = useState<Record<string, boolean>>({})
  const [appExpanded, setAppExpanded] = useState<Record<string, boolean>>({})
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)

  const presetToolLinks = useMemo(
    () => getBaseLayoutItems(baseAppLayout).filter((item) => item.type === 'link'),
    [baseAppLayout]
  )
  const profileIdSet = useMemo(() => new Set(profiles.map((p) => p.id)), [profiles])
  const visibleRecents = useMemo(() => {
    const fromHistory = recentWorkspaces.filter((r) => profileIdSet.has(r.profileId))
    if (fromHistory.length > 0) {
      return fromHistory.slice(0, 5)
    }
    return []
  }, [recentWorkspaces, profileIdSet])

  const isProfileOpen = (profileId: string): boolean => {
    if (profileId in profileExpanded) {
      return profileExpanded[profileId]!
    }
    return profileId === activeProfileId
  }

  const isAppOpen = (profileId: string, appId: AppId): boolean => {
    const key = `${profileId}:${appId}`
    if (key in appExpanded) {
      return appExpanded[key]!
    }
    return profileId === activeProfileId && activeAppId === appId
  }

  const profileUnread = (profileId: string): number =>
    APP_IDS.reduce((sum, appId) => sum + (unreadCounts[unreadKey(profileId, appId)] ?? 0), 0)

  const commitRename = (profileId: string): void => {
    const trimmed = renameValue.trim()
    onRename(profileId, trimmed)
    setRenamingId(null)
  }

  return { profiles, activeProfileId, activeAppId, selectedTeamId, email, onEmailChange, googleBusy, unreadCounts, recentWorkspaces, onAddGoogle, onCancelGoogle, onSelect, onSelectApp, onDelete, onRename, onToggleMute, onReorder, onOpenInSplit, onOpenWorkspace, onPinFromAvailable, onUnpin, onAddPlatform, onNewProject, onNewProfile, onObserver, onOpenAccountsSettings, onOpenProfilesHub, activeCustomLinkId, onSelectCustomLink, dashboardSlot, propSidebarLook, showRecentSection, showGoogleEmailInputInSidebar, showObserverViewHeader, baseAppLayout, showSidebarItemActions, showSidebarProfileHideButton, showSidebarProfileNavButton, showSidebarDashboardNavButton, showCosmicProfileNavButtons, sidebarButtons, onToast, activeLook, cosmicLevel1, isCosmicManagedMiddle, profileExpanded, setProfileExpanded, appExpanded, setAppExpanded, renamingId, setRenamingId, renameValue, setRenameValue, dragId, setDragId, presetToolLinks, profileIdSet, visibleRecents, isProfileOpen, isAppOpen, profileUnread, commitRename }
}

export type SidebarCtx = ReturnType<typeof useProfileSidebar>
