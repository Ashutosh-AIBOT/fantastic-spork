// All state and handlers of AccountsManagementModal. The tabs read what they need from this one object.
import type { Company } from '../../../../shared/company-contract'
import { useScopedProfiles } from './use-scoped-profiles'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { restoreTrashedCard } from '../../../../shared/card-trash'
import type { DashboardProject, ProjectWorkflowStatus } from '../../../../shared/dashboard-contract'
import { CustomLink, Profile, isGlobalAccountProfile, isIndividualProfile } from '../../../../shared/types'
import { useDashboardStore } from '../../../../renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../../../renderer/src/hooks/useProfiles'
import { CardDeleteTarget, ProfileDeleteTarget } from '../DeleteConfirmNoticeModal'

export type HubNavSection = 'observer' | 'global' | 'individual'
export interface AccountsManagementModalProps {
  open: boolean
  onClose: () => void
  onAddWebsite?: () => void
  onNewProject?: () => void
  onNewProfile?: () => void
  onAddGoogleAccount?: () => void
  onSelectProfile?: (profileId: string) => void
  onOpenCustomLink?: (profileId: string, link: CustomLink) => void
  onOpenObserver?: () => void
  company?: Company | null; companies?: Company[] // the working space whose profiles the hub lists
}

export function useAccountsHub(props: AccountsManagementModalProps) {
  const { open, onClose, onAddWebsite, onNewProject, onNewProfile, onAddGoogleAccount, onSelectProfile: _onSelectProfile, onOpenCustomLink: _onOpenCustomLink, onOpenObserver } = props
  const { profiles, system } = useScopedProfiles(props.company, props.companies)
  const activeProfileId = useProfileStore((s) => s.activeProfileId)
  const snapshot = useDashboardStore((s) => s.snapshot)
  const loadSnapshot = useDashboardStore((s) => s.loadSnapshot)
  const upsertProject = useDashboardStore((s) => s.upsertProject)

  // Strict scopes: global company accounts, and genuine individual client profiles
  const globalProfiles = useMemo(() => profiles.filter(isGlobalAccountProfile), [profiles])
  const individualProfiles = useMemo(() => profiles.filter(isIndividualProfile), [profiles])

  // Navigation State in Hub: default to individual if available, else global
  const [activeSection, setActiveSection] = useState<HubNavSection>('individual')
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null)
  const [profilesDropdownExpanded, setProfilesDropdownExpanded] = useState(true)

  // Project Filter State: 'all' | 'active' | 'stopped' | 'archived'
  const [projectStatusFilter, setProjectStatusFilter] = useState<'all' | 'active' | 'stopped' | 'archived'>('all')
  const [errorMsg] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'card'; card: CardDeleteTarget }
    | { type: 'profile'; profile: ProfileDeleteTarget }
    | null
  >(null)

  const handleConfirmCardDelete = async (cardId: string): Promise<void> => {
    await useDashboardStore.getState().deleteProject(cardId)
    await loadSnapshot()
  }

  const handleConfirmProfileDelete = async (profileId: string, deleteCards: boolean): Promise<void> => {
    await useProfileStore.getState().deleteProfile(profileId, deleteCards)
    await loadSnapshot()
    const remaining = individualProfiles.filter((p) => p.id !== profileId)
    if (remaining.length > 0) {
      setSelectedProfileId(remaining[0]!.id)
    } else {
      setActiveSection('global')
    }
  }

  // Ensure snapshot is loaded when hub opens
  useEffect(() => {
    if (open) {
      void loadSnapshot()
    }
  }, [open, loadSnapshot])

  // Select initial individual profile strictly
  useEffect(() => {
    if (individualProfiles.length > 0) {
      if (!selectedProfileId || !individualProfiles.some((p) => p.id === selectedProfileId)) {
        setSelectedProfileId(individualProfiles[0]!.id)
      }
    } else {
      setSelectedProfileId(null)
    }
  }, [individualProfiles, selectedProfileId])

  // Current selected individual profile
  const currentProfile = useMemo(() => {
    return individualProfiles.find((p) => p.id === selectedProfileId) || individualProfiles[0] || null
  }, [individualProfiles, selectedProfileId])

  // All projects across entire app
  const allProjects: DashboardProject[] = useMemo(() => {
    return (snapshot?.projects ?? []).map((p) => p.project)
  }, [snapshot])

  // Projects belonging to current selected profile
  const profileProjects: DashboardProject[] = useMemo(() => {
    if (!currentProfile) return []
    return allProjects.filter((p) => p.profileId === currentProfile.id)
  }, [allProjects, currentProfile])

  // Filtered projects by workflow status
  const filteredProjects = useMemo(() => {
    return profileProjects.filter((p) => {
      const status: ProjectWorkflowStatus = p.workflowStatus || 'active'
      if (projectStatusFilter === 'all') return true
      if (projectStatusFilter === 'active') return status === 'active'
      if (projectStatusFilter === 'stopped') return status === 'stopped'
      if (projectStatusFilter === 'archived') return status === 'completed' || status === 'removed'
      return true
    })
  }, [profileProjects, projectStatusFilter])

  // Count metrics for filters
  const projectMetrics = useMemo(() => {
    let active = 0
    let stopped = 0
    let archived = 0
    for (const p of profileProjects) {
      const st = p.workflowStatus || 'active'
      if (st === 'active') active++
      else if (st === 'stopped') stopped++
      else if (st === 'completed' || st === 'removed') archived++
    }
    return { all: profileProjects.length, active, stopped, archived }
  }, [profileProjects])

  // Handler for updating a project's workflow status
  const handleUpdateProjectStatus = useCallback(
    async (project: DashboardProject, newStatus: ProjectWorkflowStatus) => {
      try {
        await upsertProject({
          ...project,
          workflowStatus: newStatus
        })
      } catch (err) {
        console.error('Failed to update project status:', err)
      }
    },
    [upsertProject]
  )

  const handleToggleCardSidebarVisibility = useCallback(
    async (project: DashboardProject) => {
      try {
        const isHidden = project.hiddenInSidebar || project.workflowStatus === 'removed'
        const nextHidden = !isHidden
        await upsertProject(!nextHidden && project.workflowStatus === 'removed' ? restoreTrashedCard(project) : { ...project, hiddenInSidebar: nextHidden })
      } catch (err) {
        console.error('Failed to toggle card sidebar visibility:', err)
      }
    },
    [upsertProject]
  )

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


  return { open, onClose, onAddWebsite, onNewProject: system ? undefined : onNewProject, onNewProfile: system ? undefined : onNewProfile, onAddGoogleAccount, onOpenObserver, profiles, activeProfileId, snapshot, loadSnapshot, upsertProject, globalProfiles, individualProfiles, activeSection, setActiveSection, selectedProfileId, setSelectedProfileId, profilesDropdownExpanded, setProfilesDropdownExpanded, projectStatusFilter, setProjectStatusFilter, deleteTarget, setDeleteTarget, handleConfirmCardDelete, handleConfirmProfileDelete, currentProfile, allProjects, profileProjects, filteredProjects, projectMetrics, handleUpdateProjectStatus, handleToggleCardSidebarVisibility, handleToggleSidebarVisibility , errorMsg }
}

export type AccountsManagementModalCtx = ReturnType<typeof useAccountsHub>
