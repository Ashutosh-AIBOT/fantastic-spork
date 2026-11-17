// The source and section lists of the workspace sidebar, built from the card state.
import type React from 'react'
import { useRef, useMemo, useEffect } from 'react'
import type { ProjectSource } from '../../../../../shared/dashboard-contract'
import { NAV_SECTIONS, clampNavWidth, sectionOfSelection, type NavRow } from '../workspace-nav'



import type { SidebarCardState } from './use-sidebar-card-state'

export function useSidebarLists(a: SidebarCardState) {
  const { projectId, sources, view, nav, onResize, asideRef, layout, profiles, cardSlackAuth, cardAuth, snapshot, isMinimal, setSocialsDropdownOpen } = a
  const connectedSocialSources = useMemo(() => {
    const seen = new Set<string>()
    return (sources ?? []).filter((s) => {
      if (s.enabled === false) return false
      // Only internal mock AgentWork stub is excluded from Socials; client and team accounts belong here.
      if (s.role === 'ours' && (s.id === 'src-agentwork' || s.workspaceId === 'T_AGENTWORK')) {
        return false
      }

      const p = (s.platform || '').toLowerCase()
      const isSocial =
        p === 'slack' ||
        p === 'teams' ||
        p === 'whatsapp' ||
        s.kind === 'token' ||
        (s.kind === 'browser' &&
          !s.url?.toLowerCase().includes('google.com') &&
          !s.url?.toLowerCase().includes('mail.google'))
      if (!isSocial) return false

      // Active session/token check
      const hasToken = s.kind === 'token'
      const hasSession = Boolean(s.workspaceId) || Boolean(s.profileId)
      if (!hasToken && !hasSession) return false

      // Deduplicate by platform so only one workspace per platform appears in Chat with Socials
      if (seen.has(p)) return false
      seen.add(p)
      return true
    })
  }, [sources])

  const activeProject = useMemo(() => {
    return snapshot?.projects?.find((p) => p.project.id === projectId)?.project ?? null
  }, [snapshot, projectId])

  // Synthesize active social sources when card cookies exist but sources are not yet populated in project
  const synthesizedSources = useMemo<ProjectSource[]>(() => {
    const synth: ProjectSource[] = []
    const hasSlack = connectedSocialSources.some((s) => (s.platform || 'slack').toLowerCase() === 'slack')
    const slackAuthed =
      cardSlackAuth ||
      cardAuth.slack ||
      Boolean(
        activeProject?.teamId &&
          !activeProject.teamId.startsWith('pending-') &&
          activeProject.teamId !== 'team'
      )
    if (!hasSlack && slackAuthed) {
      synth.push({
        id: `src-synth-slack-${projectId}`,
        kind: 'browser',
        platform: 'slack',
        profileId: activeProject?.profileId ?? 'default',
        workspaceId: activeProject?.teamId || 'team',
        workspaceName: activeProject?.teamName || view.identity?.teamName || 'Slack Workspace',
        channels: [],
        role: 'ours',
        enabled: true,
        status: 'connected',
        backfillDays: 7,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
    }

    const hasTeams = connectedSocialSources.some((s) => (s.platform || '').toLowerCase() === 'teams')
    if (!hasTeams && cardAuth.teams) {
      synth.push({
        id: `src-synth-teams-${projectId}`,
        kind: 'browser',
        platform: 'teams',
        profileId: activeProject?.profileId ?? 'default',
        workspaceId: 'teams-main',
        workspaceName: 'Microsoft Teams',
        channels: [],
        role: 'ours',
        enabled: true,
        status: 'connected',
        backfillDays: 7,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
    }

    const hasWhatsApp = connectedSocialSources.some((s) => (s.platform || '').toLowerCase() === 'whatsapp')
    if (!hasWhatsApp && cardAuth.whatsapp) {
      synth.push({
        id: `src-synth-whatsapp-${projectId}`,
        kind: 'browser',
        platform: 'whatsapp',
        profileId: activeProject?.profileId ?? 'default',
        workspaceId: 'whatsapp-main',
        workspaceName: 'WhatsApp',
        channels: [],
        role: 'ours',
        enabled: true,
        status: 'connected',
        backfillDays: 7,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
    }

    return synth
  }, [connectedSocialSources, cardSlackAuth, cardAuth, projectId, activeProject, view.identity?.teamName])

  const allSocialSources = useMemo(() => {
    return [...connectedSocialSources, ...synthesizedSources]
  }, [connectedSocialSources, synthesizedSources])

  // Prevent temporary flicker of "No active social sessions" during project load
  const lastSocialSourcesRef = useRef<typeof allSocialSources>([])
  useEffect(() => {
    if (allSocialSources.length > 0) {
      lastSocialSourcesRef.current = allSocialSources
    }
  }, [allSocialSources])

  const effectiveSocialSources =
    allSocialSources.length > 0
      ? allSocialSources
      : sources === undefined && lastSocialSourcesRef.current.length > 0
        ? lastSocialSourcesRef.current
        : allSocialSources

  useEffect(() => {
    if (nav.selection?.startsWith('m:social:')) {
      setSocialsDropdownOpen(true)
    }
  }, [nav.selection])

  // Collect all globally available workspaces and links grouped across profiles
  const globalProfileGroups = useMemo(() => {
    const activeItems = layout.custom.activeGlobalItems
    const allowedLinks = layout.custom.allowedGlobalLinks

    return profiles.map((p) => {
      const pName = p.customName || p.displayName
      const rawSlackWorkspaces = p.apps?.slack?.availableWorkspaces ?? []
      const rawCustomLinks = p.customLinks ?? []

      // Filter Slack workspaces: must be active (if activeGlobalItems is defined) and allowed (if allowedGlobalLinks is defined)
      const slackWorkspaces = rawSlackWorkspaces.filter((w) => {
        const key = `ws:${p.id}:${w.teamId}`
        if (activeItems !== undefined && !activeItems.includes(key)) return false
        if (allowedLinks !== undefined && !allowedLinks.includes(key)) return false
        return true
      })

      // Filter custom links: must be active and allowed
      const customLinks = rawCustomLinks.filter((l) => {
        if (activeItems !== undefined && !activeItems.includes(l.id)) return false
        if (allowedLinks !== undefined && !allowedLinks.includes(l.id)) return false
        return true
      })

      return {
        profileId: p.id,
        profileName: pName,
        slackWorkspaces,
        customLinks,
        hasItems: slackWorkspaces.length > 0 || customLinks.length > 0
      }
    }).filter((g) => g.hasItems)
  }, [profiles, layout.custom.activeGlobalItems, layout.custom.allowedGlobalLinks])

  const totalGlobalItemsCount = useMemo(() => {
    return globalProfileGroups.reduce(
      (sum, g) => sum + g.slackWorkspaces.length + g.customLinks.length,
      0
    )
  }, [globalProfileGroups])

  const activeSections = useMemo(() => {
    const scheduled = (sources ?? []).some(
      (source) =>
        source.kind === 'browser' && source.enabled !== false && source.scheduleEnabled === true
    )
    const keep = (sections: typeof NAV_SECTIONS): typeof NAV_SECTIONS =>
      sections.map((section) => ({
        ...section,
        rows: section.rows.filter((row) => row.id !== 'm:schedules' || scheduled)
      }))

    if (isMinimal) {
      return keep(NAV_SECTIONS.filter((s) => s.key === 'slack'))
    }
    if (layout.mode === 'full') {
      return keep(NAV_SECTIONS)
    }
    // custom layout mode
    const hidden = new Set(layout.custom.hiddenSections)
    const order = layout.custom.sectionOrder
    const visible = NAV_SECTIONS.filter((s) => !hidden.has(s.key))
    if (!order || order.length === 0) return keep(visible)
    return keep(
      [...visible].sort((a, b) => {
        const idxA = order.indexOf(a.key)
        const idxB = order.indexOf(b.key)
        if (idxA === -1 && idxB === -1) return 0
        if (idxA === -1) return 1
        if (idxB === -1) return -1
        return idxA - idxB
      })
    )
  }, [isMinimal, layout, sources])

  const rowActive = (row: NavRow): boolean =>
    nav.openGroup === sectionOfSelection(row.id) && nav.selection === row.id

  const startResize = (event: React.PointerEvent<HTMLDivElement>): void => {
    event.preventDefault()
    const handle = event.currentTarget
    const body = asideRef.current?.closest('.ws-body') as HTMLElement | null
    const startX = event.clientX
    const startW = nav.width
    let latest = startW
    handle.classList.add('is-dragging')
    document.body.classList.add('is-resizing-nav')
    handle.setPointerCapture(event.pointerId)

    const onMove = (ev: PointerEvent): void => {
      latest = clampNavWidth(startW + (ev.clientX - startX))
      body?.style.setProperty('--ws-nav-w', `${latest}px`)
    }
    const onUp = (ev: PointerEvent): void => {
      handle.releasePointerCapture(ev.pointerId)
      handle.classList.remove('is-dragging')
      document.body.classList.remove('is-resizing-nav')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      onResize(latest)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  const onResizeKey = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const step = event.shiftKey ? 32 : 12
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      onResize(clampNavWidth(nav.width - step))
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      onResize(clampNavWidth(nav.width + step))
    }
  }

  return { connectedSocialSources, activeProject, synthesizedSources, allSocialSources, lastSocialSourcesRef, effectiveSocialSources, globalProfileGroups, totalGlobalItemsCount, activeSections, rowActive, startResize, onResizeKey }
}
