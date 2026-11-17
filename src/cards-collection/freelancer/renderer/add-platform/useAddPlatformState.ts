// All state and handlers of AddPlatformPage. The tabs read what they need from this one object.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { isGlobalAccountProfile, isIndividualProfile } from '../../../../shared/types'
import { useProfileStore } from '../../../../renderer/src/hooks/useProfiles'
import { useDashboardStore } from '../../../../renderer/src/hooks/useDashboard'
import type { ProjectSource } from '../../../../shared/dashboard-contract'

export interface AddPlatformPageProps {
  open: boolean
  onClose: () => void
  initialProfileId?: string | null
  initialCardId?: string | null
  onOpenProfilesHub?: () => void
  onNewProject?: () => void
  onNewProfile?: () => void
}

export function useAddPlatformState(props: AddPlatformPageProps) {
  const { open, onClose, initialProfileId, initialCardId, onOpenProfilesHub, onNewProject, onNewProfile } = props
  const profiles = useProfileStore((s) => s.profiles)
  const activeProfileId = useProfileStore((s) => s.activeProfileId)
  const snapshot = useDashboardStore((s) => s.snapshot)
  const upsertProject = useDashboardStore((s) => s.upsertProject)

  const allProjects = (snapshot?.projects ?? []).map((p) => p.project)

  // Navigation state in left sidebar: 'observer' | 'global' | 'individual'
  const [activeSection, setActiveSection] = useState<'observer' | 'global' | 'individual'>('global')
  const [selectedProfileId, setSelectedProfileId] = useState<string>('')
  const [selectedCardId, setSelectedCardId] = useState<string>('')
  const [profilesDropdownExpanded, setProfilesDropdownExpanded] = useState<boolean>(true)

  // Card tab inside individual card view: 'global' | 'my' | 'client'
  const [cardTab, setCardTab] = useState<'global' | 'my' | 'client'>('global')

  // Form states
  const [customName, setCustomName] = useState('')
  const [customUrl, setCustomUrl] = useState('')
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; error?: boolean } | null>(null)
  const [addingPreset, setAddingPreset] = useState<string | null>(null)
  const [cardItemPlatform, setCardItemPlatform] = useState<string>('slack')
  const [cardItemName, setCardItemName] = useState('')
  const [cardItemUrl, setCardItemUrl] = useState('')
  const [busy, setBusy] = useState(false)

  // Profile classification matching AccountsManagementModal strictly
  const globalProfiles = useMemo(() => profiles.filter(isGlobalAccountProfile), [profiles])
  const individualProfiles = useMemo(() => profiles.filter(isIndividualProfile), [profiles])

  useEffect(() => {
    if (initialProfileId) {
      const isIndiv = individualProfiles.some((p) => p.id === initialProfileId)
      if (isIndiv) {
        setActiveSection('individual')
        setSelectedProfileId(initialProfileId)
        const userProjects = allProjects.filter((p) => p.profileId === initialProfileId && (p.workflowStatus ?? 'active') !== 'removed')
        if (initialCardId) {
          setSelectedCardId(initialCardId)
        } else if (userProjects.length > 0) {
          setSelectedCardId(userProjects[0]!.id)
        }
      } else {
        setActiveSection('global')
        setSelectedProfileId(initialProfileId)
      }
    } else if (activeProfileId) {
      const activeProf = profiles.find((p) => p.id === activeProfileId)
      const isIndiv = activeProf ? isIndividualProfile(activeProf) : false
      if (isIndiv) {
        setActiveSection('individual')
        setSelectedProfileId(activeProfileId)
        const userProjects = allProjects.filter((p) => p.profileId === activeProfileId && (p.workflowStatus ?? 'active') !== 'removed')
        if (userProjects.length > 0) {
          setSelectedCardId(userProjects[0]!.id)
        }
      } else {
        setActiveSection('global')
        setSelectedProfileId(activeProfileId)
      }
    } else if (individualProfiles.length > 0) {
      setActiveSection('individual')
      setSelectedProfileId(individualProfiles[0]!.id)
      const userProjects = allProjects.filter((p) => p.profileId === individualProfiles[0]!.id && (p.workflowStatus ?? 'active') !== 'removed')
      if (userProjects.length > 0) {
        setSelectedCardId(userProjects[0]!.id)
      }
    } else if (globalProfiles.length > 0) {
      setSelectedProfileId(globalProfiles[0]!.id)
    }
  }, [initialProfileId, initialCardId, activeProfileId, profiles.length])

  // Current selected project card (if in individual section)
  const currentCard = allProjects.find((p) => p.id === selectedCardId)

  // Handler for adding global preset link
  const handleAddGlobalLink = useCallback(
    async (name: string, url: string) => {
      const targetId = selectedProfileId || activeProfileId || profiles[0]?.id
      if (!targetId) {
        setFeedbackMsg({ text: 'Please select a profile first.', error: true })
        return
      }
      setFeedbackMsg(null)
      try {
        const updated = await window.api.profiles.addCustomLink(targetId, {
          name,
          url
        })
        useProfileStore.setState((prev) => ({
          profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p))
        }))
        setFeedbackMsg({ text: `Successfully added ${name} to sidebar!`, error: false })
        setCustomName('')
        setCustomUrl('')
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        setFeedbackMsg({ text: msg, error: true })
      }
    },
    [selectedProfileId, activeProfileId, profiles]
  )

  // Handler for adding card-level custom account (isolated strictly to project.sources[])
  const handleAddCardSource = async (role: 'client' | 'ours') => {
    if (!currentCard) return
    if (!cardItemName.trim()) {
      setFeedbackMsg({ text: 'Please provide an account or name', error: true })
      return
    }

    setBusy(true)
    setFeedbackMsg(null)
    try {
      const formattedUrl = cardItemUrl.trim()
        ? cardItemUrl.trim().startsWith('http')
          ? cardItemUrl.trim()
          : `https://${cardItemUrl.trim()}`
        : undefined

      const now = new Date().toISOString()
      const existingSources = currentCard.sources ?? []
      const newSource: ProjectSource = {
        id: `src-custom-${Date.now().toString(36)}`,
        kind: 'browser',
        platform: cardItemPlatform || 'slack',
        profileId: currentCard.profileId || selectedProfileId,
        workspaceId: `custom-${Date.now().toString(36)}`,
        workspaceName: cardItemName.trim(),
        url: formattedUrl,
        channels: [],
        role,
        backfillDays: 7,
        enabled: true,
        status: 'connected',
        createdAt: now,
        updatedAt: now
      }

      await upsertProject({
        ...currentCard,
        sources: [...existingSources, newSource]
      })

      setFeedbackMsg({
        text: `Added "${cardItemName.trim()}" to ${currentCard.name} (${role === 'client' ? 'Client Accounts' : 'My Accounts'})!`,
        error: false
      })
      setCardItemName('')
      setCardItemUrl('')
    } catch (err: any) {
      setFeedbackMsg({ text: err instanceof Error ? err.message : 'Failed to save source', error: true })
    } finally {
      setBusy(false)
    }
  }

  // Handler for adding global workspace to card
  const handleAddWorkspaceToCard = async (
    profileId: string,
    teamId: string,
    teamName: string,
    role: 'client' | 'ours'
  ) => {
    if (!currentCard) return
    setBusy(true)
    setFeedbackMsg(null)
    try {
      const existingSources = currentCard.sources ?? []
      const duplicate = existingSources.some(
        (s) => s.workspaceId === teamId && s.profileId === profileId
      )
      if (duplicate) {
        setFeedbackMsg({ text: `${teamName} is already added as a source for this project.`, error: true })
        return
      }

      const now = new Date().toISOString()
      const newSource: ProjectSource = {
        id: `src-browser-${Date.now().toString(36)}`,
        kind: 'browser',
        platform: 'slack',
        profileId,
        workspaceId: teamId,
        workspaceName: teamName,
        channels: [],
        role,
        backfillDays: 7,
        enabled: true,
        status: 'connected',
        selectionMode: 'include',
        createdAt: now,
        updatedAt: now
      }

      await upsertProject({
        ...currentCard,
        sources: [...existingSources, newSource]
      })

      setFeedbackMsg({ text: `Added ${teamName} to ${currentCard.name}`, error: false })
    } catch (err: any) {
      setFeedbackMsg({ text: err instanceof Error ? err.message : 'Failed to add source', error: true })
    } finally {
      setBusy(false)
    }
  }


  // Profile-grouped structure of all available workspaces and links for card global tab
  const profileGroups = profiles
    .map((p) => {
      const pName = p.customName || p.displayName
      const slackWorkspaces = p.apps?.slack?.availableWorkspaces ?? []
      const customLinks = p.customLinks ?? []
      return {
        profileId: p.id,
        profileName: pName,
        slackWorkspaces,
        customLinks,
        hasItems: slackWorkspaces.length > 0 || customLinks.length > 0
      }
    })
    .filter((g) => g.hasItems)

  return { open, onClose, initialProfileId, initialCardId, onOpenProfilesHub, onNewProject, onNewProfile, profiles, activeProfileId, snapshot, upsertProject, allProjects, activeSection, setActiveSection, selectedProfileId, setSelectedProfileId, selectedCardId, setSelectedCardId, profilesDropdownExpanded, setProfilesDropdownExpanded, cardTab, setCardTab, customName, setCustomName, customUrl, setCustomUrl, feedbackMsg, setFeedbackMsg, addingPreset, setAddingPreset, cardItemPlatform, setCardItemPlatform, cardItemName, setCardItemName, cardItemUrl, setCardItemUrl, busy, setBusy, globalProfiles, individualProfiles, currentCard, handleAddGlobalLink, handleAddCardSource, handleAddWorkspaceToCard, profileGroups }
}

export type AddPlatformPageCtx = ReturnType<typeof useAddPlatformState>
