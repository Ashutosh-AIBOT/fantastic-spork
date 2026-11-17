// All state and handlers of CardAddModal. The tabs read what they need from this one object.
import type { BaseAppLayoutKey } from '../../../../shared/base-app-presets'
import React, { useState, useEffect } from 'react'
import { useProfileStore } from '../../../../renderer/src/hooks/useProfiles'
import { useDashboardStore } from '../../../../renderer/src/hooks/useDashboard'
import type { DashboardProject, ProjectSource } from '../../../../shared/dashboard-contract'
import { useSidebarLayout } from '../use-sidebar-layout'

export interface CardAddModalProps {
  open: boolean
  project: DashboardProject
  defaultTab?: 'global' | 'my' | 'client'
  baseAppLayout?: BaseAppLayoutKey
  onClose: () => void
  onSuccess?: (msg: string) => void
}

export function useCardAddState(props: CardAddModalProps) {
  const { open, project, defaultTab = 'global', baseAppLayout: propBaseAppLayout, onClose, onSuccess } = props
  const [tab, setTab] = useState<'global' | 'my' | 'client'>(defaultTab)
  const [activeLayout, setActiveLayout] = useState<BaseAppLayoutKey>(propBaseAppLayout ?? 'extended')

  useEffect(() => {
    if (propBaseAppLayout) {
      setActiveLayout(propBaseAppLayout)
    } else {
      void window.api?.app?.getSettings?.().then((s: any) => {
        if (s?.baseAppLayout) setActiveLayout(s.baseAppLayout)
      })
    }
  }, [propBaseAppLayout])

  React.useEffect(() => {
    if (open && defaultTab) {
      setTab(defaultTab)
    }
  }, [open, defaultTab])
  const profiles = useProfileStore((s) => s.profiles)
  const upsertProject = useDashboardStore((s) => s.upsertProject)
  const { layout, updateLayout } = useSidebarLayout(project.id)

  const handleToggleActiveGlobalItem = (itemId: string, allItemIds: string[]) => {
    const current = layout.custom.activeGlobalItems !== undefined
      ? [...layout.custom.activeGlobalItems]
      : [...allItemIds]

    let updatedActive: string[]
    if (current.includes(itemId)) {
      updatedActive = current.filter((id) => id !== itemId)
    } else {
      updatedActive = [...current, itemId]
    }

    const currentAllowed = layout.custom.allowedGlobalLinks !== undefined
      ? [...layout.custom.allowedGlobalLinks]
      : [...allItemIds]
    const updatedAllowed = current.includes(itemId)
      ? currentAllowed.filter((id) => id !== itemId)
      : (currentAllowed.includes(itemId) ? currentAllowed : [...currentAllowed, itemId])

    updateLayout({
      ...layout,
      custom: {
        ...layout.custom,
        activeGlobalItems: updatedActive,
        allowedGlobalLinks: updatedAllowed
      }
    })
  }

  const handleToggleAllowedGlobalLink = (linkId: string, allGlobalItemIds: string[]) => {
    const current = layout.custom.allowedGlobalLinks !== undefined
      ? [...layout.custom.allowedGlobalLinks]
      : [...allGlobalItemIds]

    let updated: string[]
    if (current.includes(linkId)) {
      updated = current.filter((id) => id !== linkId)
    } else {
      updated = [...current, linkId]
    }

    updateLayout({
      ...layout,
      custom: {
        ...layout.custom,
        allowedGlobalLinks: updated
      }
    })
  }

  // Profile-grouped structure of all available workspaces and links
  const profileGroups = profiles.map((p) => {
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
  }).filter((g) => g.hasItems)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form states for My Accounts & Client Accounts
  const [itemPlatform, setItemPlatform] = useState<string>('slack')
  const [itemName, setItemName] = useState('')
  const [itemUrl, setItemUrl] = useState('')


  const handleAddWorkspaceFromGlobal = async (
    profileId: string,
    teamId: string,
    teamName: string,
    role: 'client' | 'ours'
  ) => {
    setBusy(true)
    setError(null)
    try {
      const existingSources = project.sources ?? []
      const duplicate = existingSources.some(
        (s) => s.workspaceId === teamId && s.profileId === profileId
      )
      if (duplicate) {
        setError(`${teamName} is already added as a source for this project.`)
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

      const updatedSources = [...existingSources, newSource]

      // If draft-project, do not persist to disk, only pass in memory
      if (project.id === 'draft-project' || project.id.startsWith('draft-')) {
        project.sources = updatedSources
        onSuccess?.(`Added ${teamName} to ${project.name}`)
        onClose()
        return
      }

      await upsertProject({
        ...project,
        sources: updatedSources
      })

      onSuccess?.(`Added ${teamName} to ${project.name}`)
      onClose()
    } catch (err: any) {
      setError(err instanceof Error ? err.message : 'Failed to add source')
    } finally {
      setBusy(false)
    }
  }

  const handleAddCustomAccount = async (role: 'client' | 'ours') => {
    if (!itemName.trim()) {
      setError('Please provide an account or channel name')
      return
    }

    // Resolve a real profile ID (never pass virtual manual: tokens to profile store APIs)
    const validProfile =
      profiles.find((p) => p.id === project.profileId && !p.id.startsWith('manual:')) ||
      profiles.find((p) => !p.id.startsWith('manual:') && (p.isGlobalProfile || p.id === 'global-account-profile')) ||
      profiles.find((p) => !p.id.startsWith('manual:')) ||
      profiles[0]

    const targetProfileId = validProfile?.id
    if (!targetProfileId) {
      setError('No profile available to attach to')
      return
    }

    setBusy(true)
    setError(null)
    try {
      const formattedUrl = itemUrl.trim()
        ? (itemUrl.trim().startsWith('http') ? itemUrl.trim() : `https://${itemUrl.trim()}`)
        : undefined

      // Register source on the card's project.sources[] directly (isolated to this card)
      const now = new Date().toISOString()
      const existingSources = project.sources ?? []
      const newSource: ProjectSource = {
        id: `src-custom-${Date.now().toString(36)}`,
        kind: 'browser',
        platform: itemPlatform || 'slack',
        profileId: targetProfileId,
        workspaceId: `custom-${Date.now().toString(36)}`,
        workspaceName: itemName.trim(),
        url: formattedUrl,
        channels: [],
        role,
        backfillDays: 7,
        enabled: true,
        status: 'connected',
        createdAt: now,
        updatedAt: now
      }

      const updatedSources = [...existingSources, newSource]

      // If draft-project, do not persist to disk, only pass in memory
      if (project.id === 'draft-project' || project.id.startsWith('draft-')) {
        project.sources = updatedSources
        onSuccess?.(`Added ${itemName.trim()} to ${role === 'client' ? 'Client Accounts' : 'My Accounts'}`)
        onClose()
        return
      }

      await upsertProject({
        ...project,
        sources: updatedSources
      })

      onSuccess?.(`Added ${itemName.trim()} to ${role === 'client' ? 'Client Accounts' : 'My Accounts'}`)
      onClose()
    } catch (err: any) {
      setError(err instanceof Error ? err.message : 'Failed to save account')
    } finally {
      setBusy(false)
    }
  }

  const mySourcesCount = (project.sources ?? []).filter((s) => s.role === 'ours').length
  const clientSourcesCount = (project.sources ?? []).filter((s) => s.role === 'client').length
  const totalGlobalItems = profileGroups.reduce(
    (acc, g) => acc + g.slackWorkspaces.length + g.customLinks.length,
    0
  )

  const handleToggleSourceEnabled = async (sourceId: string, currentEnabled: boolean) => {
    try {
      const updatedSources = (project.sources ?? []).map((s) =>
        s.id === sourceId ? { ...s, enabled: !currentEnabled } : s
      )
      await upsertProject({
        ...project,
        sources: updatedSources
      })
    } catch (err: any) {
      setError(err instanceof Error ? err.message : 'Failed to update source')
    }
  }

  const handleRemoveSource = async (sourceId: string) => {
    try {
      const updatedSources = (project.sources ?? []).filter((s) => s.id !== sourceId)
      await upsertProject({
        ...project,
        sources: updatedSources
      })
      onSuccess?.('Source removed from card')
    } catch (err: any) {
      setError(err instanceof Error ? err.message : 'Failed to remove source')
    }
  }

  return { open, project, defaultTab, propBaseAppLayout, onClose, onSuccess, tab, setTab, activeLayout, setActiveLayout, profiles, upsertProject, layout, updateLayout, handleToggleActiveGlobalItem, handleToggleAllowedGlobalLink, profileGroups, busy, setBusy, error, setError, itemPlatform, setItemPlatform, itemName, setItemName, itemUrl, setItemUrl, handleAddWorkspaceFromGlobal, handleAddCustomAccount, mySourcesCount, clientSourcesCount, totalGlobalItems, handleToggleSourceEnabled, handleRemoveSource }
}

export type CardAddModalCtx = ReturnType<typeof useCardAddState>
