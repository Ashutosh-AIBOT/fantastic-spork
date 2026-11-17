// State, effects and shared pieces of the workspace content area. The branches only draw.
import { useState, useEffect, useMemo } from 'react'
import type { CardView, CardSummary } from '../card-view'
import type { DashboardProject, DashboardProjectSnapshot, ProjectSource } from '../../../../shared/dashboard-contract'
import { panelMeta } from '../workspace-meta'
import { SourceChannelPicker } from '../SourceChannelPicker'
import { ControlModalHost } from '../../../../renderer/src/layout/ControlModalHost'
import { embedVisibleForLayout } from '../embed-layout'
import { useProfileStore } from '../../../../renderer/src/hooks/useProfiles'
import { useDashboardStore } from '../../../../renderer/src/hooks/useDashboard'
import { isChannelId, isGlobalWorkspaceId, isSocialChatId, type ConnectorChannelLists, type SelectionId, type WorkspaceNavState } from '../workspace-nav'
import type { AppId } from '../../../../shared/types'
import { suiteName } from '../../../../shared/suites'
export interface WorkspaceContentProps {
  view: CardView
  summary: CardSummary
  project: DashboardProject
  snapshot: DashboardProjectSnapshot
  nav: WorkspaceNavState
  channels: ConnectorChannelLists
  syncing: boolean
  onSync: () => void
  onOpenSettings: () => void
  onSelect: (selection: SelectionId) => void
  /** Dashboard overview → chat hand-off. */
  chatDraft?: string | null
  onConsumeChatDraft?: () => void
}

export function useWorkspaceContent({ view, summary, project, snapshot, nav, channels, syncing, onSync, onOpenSettings, onSelect, chatDraft, onConsumeChatDraft }: WorkspaceContentProps) {
  const { centre, leftSidebar, rightSidebar, identity } = view
  const { title, desc } = panelMeta(nav, channels)
  const sel = nav.selection

  const profiles = useProfileStore((s) => s.profiles)
  const targetProfile = profiles.find((p) => p.id === project.profileId) ?? profiles[0]

  const [authBusyApp, setAuthBusyApp] = useState<AppId | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const [slackViewMode, setSlackViewMode] = useState<'messages' | 'live'>('live')
  const [cardAuthenticated, setCardAuthenticated] = useState<boolean | null>(null)
  const [_cardAuth, setCardAuth] = useState<{
    slack: boolean | null
    teams: boolean | null
    whatsapp: boolean | null
  }>({
    slack: null,
    teams: null,
    whatsapp: null
  })
  const [channelPickerSourceId, setChannelPickerSourceId] = useState<string | null>(null)
  const [controlSource, setControlSource] = useState<ProjectSource | null>(null)

  const splitMode = useDashboardStore((s) => s.splitMode)
  const splitRatio = useDashboardStore((s) => s.splitRatio)
  const setSplitRatio = useDashboardStore((s) => s.setSplitRatio)

  useEffect(() => {
    let cancelled = false
    if (!project?.id) return

    const checkAll = async () => {
      try {
        const [slackAuth, teamsAuth, whatsappAuth] = await Promise.all([
          window.api?.dashboard?.checkCardAuth?.({ projectId: project.id, appId: 'slack' }).catch(() => false),
          window.api?.dashboard?.checkCardAuth?.({ projectId: project.id, appId: 'teams' }).catch(() => false),
          window.api?.dashboard?.checkCardAuth?.({ projectId: project.id, appId: 'whatsapp' }).catch(() => false)
        ])
        if (!cancelled) {
          setCardAuth({
            slack: Boolean(slackAuth),
            teams: Boolean(teamsAuth),
            whatsapp: Boolean(whatsappAuth)
          })
          setCardAuthenticated(Boolean(slackAuth))
        }
      } catch {
        if (!cancelled) {
          setCardAuth({ slack: false, teams: false, whatsapp: false })
          setCardAuthenticated(false)
        }
      }
    }

    void checkAll()
    return () => {
      cancelled = true
    }
  }, [project?.id, authBusyApp])
  useEffect(() => {
    if (nav.selection !== 'm:schedules') return
    const scheduled = (project.sources ?? []).some(
      (source) =>
        source.kind === 'browser' && source.enabled !== false && source.scheduleEnabled === true
    )
    if (!scheduled) onSelect('m:project')
  }, [nav.selection, project.sources, onSelect])

  // Resolve genuine Slack team ID strictly for THIS card / profile, without cross-profile leakage
  const effectiveSlackTeamId = useMemo(() => {
    if (project?.teamId && /^T[A-Z0-9]+$/i.test(project.teamId)) {
      return project.teamId
    }
    const realWs = targetProfile?.apps?.slack?.availableWorkspaces?.find(
      (w) => w.teamId && /^T[A-Z0-9]+$/i.test(w.teamId)
    )
    if (realWs?.teamId) {
      return realWs.teamId
    }
    return ''
  }, [project?.teamId, targetProfile])

  // Auto-heal project teamId if placeholder
  useEffect(() => {
    if (!project || !effectiveSlackTeamId) return
    const isPlaceholder = !project.teamId || !/^T[A-Z0-9]+$/i.test(project.teamId)
    if (isPlaceholder && effectiveSlackTeamId) {
      const realWs = targetProfile?.apps?.slack?.availableWorkspaces?.find(
        (w) => w.teamId === effectiveSlackTeamId
      )
      void window.api?.dashboard?.upsertProject?.({
        project: {
          ...project,
          teamId: effectiveSlackTeamId,
          teamName: realWs?.teamName || project.teamName || 'Slack Workspace'
        }
      }).then(() => {
        void useDashboardStore.getState().loadSnapshot()
      }).catch(() => undefined)
    }
  }, [project?.id, project?.teamId, effectiveSlackTeamId, targetProfile])

  const isSocialSelection = nav.openGroup === 'xomni' && Boolean(sel && isSocialChatId(sel))

  const isEmbedActive = useMemo(() => {
    if (isSocialSelection) return !controlSource && embedVisibleForLayout(true, splitMode)
    if (nav.openGroup !== 'slack') return false
    if (channelPickerSourceId || controlSource) return false
    if (!sel) {
      return (
        slackViewMode === 'live' &&
        Boolean(cardAuthenticated === true || effectiveSlackTeamId || project.teamId || channels.teamConnected)
      )
    }
    if (sel.startsWith('c:teams') || sel.startsWith('c:whatsapp')) return true
    if (sel.startsWith('c:preset:') || sel.startsWith('c:link:') || sel.startsWith('c:custom:')) return true
    if (isGlobalWorkspaceId(sel)) return true
    const isWholeWorkspace = sel === 's:team' || sel === 's:client' || !isChannelId(sel)
    if (isWholeWorkspace && slackViewMode === 'live') {
      return Boolean(cardAuthenticated === true || effectiveSlackTeamId || project.teamId || channels.teamConnected)
    }
    return false
  }, [
    nav.openGroup,
    sel,
    isSocialSelection,
    splitMode,
    channelPickerSourceId,
    controlSource,
    slackViewMode,
    cardAuthenticated,
    effectiveSlackTeamId,
    project.teamId,
    channels.teamConnected
  ])

  useEffect(() => {
    if (nav.openGroup === 'dash' || !isEmbedActive || (splitMode === 'agent' && !isSocialSelection)) {
      void window.api?.profiles?.setEmbedVisible?.(false)
      if (nav.openGroup === 'dash') {
        void window.api?.profiles?.clearCardSlackEmbed?.()
      }
    } else {
      void window.api?.profiles?.setEmbedVisible?.(true)
    }
  }, [nav.openGroup, sel, channelPickerSourceId, controlSource, isEmbedActive, isSocialSelection, splitMode])

  useEffect(() => {
    return () => {
      void window.api?.profiles?.clearCardSlackEmbed?.()
    }
  }, [project.id])

  const handleStartCardAppLogin = async (
    projectId?: string,
    profileId?: string,
    appId?: AppId
  ) => {
    if (!projectId || !profileId || !appId) return
    setAuthBusyApp(appId)
    setAuthError(null)
    try {
      if (window.api?.profiles?.startCardAppLogin) {
        await window.api.profiles.startCardAppLogin({
          projectId,
          profileId,
          appId
        })
      } else if (window.api?.profiles?.startAppLogin) {
        await window.api.profiles.startAppLogin(profileId, appId)
      }
      const isAuth = await window.api.dashboard.checkCardAuth({ projectId, appId })
      setCardAuth((prev) => ({ ...prev, [appId]: Boolean(isAuth) }))
      if (appId === 'slack') {
        setCardAuthenticated(Boolean(isAuth))
      }
      if (isAuth) {
        await useDashboardStore.getState().loadSnapshot()
        const currentProject =
          useDashboardStore
            .getState()
            .snapshot?.projects.find((p) => p.project.id === projectId)?.project ?? project
        let existingSource = (currentProject.sources ?? []).find(
          (s) => s.kind === 'browser' && s.platform === appId && s.enabled !== false
        )
        if (!existingSource) {
          const now = new Date().toISOString()
          const newSourceId = `src-${appId}-${Date.now()}`
          const defaultWsName =
            appId === 'slack' ? 'Slack Workspace' : suiteName(appId)
          const newSource: ProjectSource = {
            id: newSourceId,
            kind: 'browser',
            platform: appId,
            profileId,
            workspaceId: appId === 'slack' ? (effectiveSlackTeamId || currentProject.teamId || 'team') : appId,
            workspaceName: currentProject.teamName || defaultWsName,
            channels: [],
            role: 'client',
            enabled: true,
            backfillDays: 7,
            status: 'connected',
            selectionMode: 'include',
            createdAt: now,
            updatedAt: now
          }
          existingSource = newSource
          await useDashboardStore.getState().upsertProject({
            ...currentProject,
            sources: [...(currentProject.sources ?? []), newSource]
          })
          await useDashboardStore.getState().loadSnapshot()
        }
        if (existingSource && !existingSource.channelsReviewedAt) {
          setChannelPickerSourceId(existingSource.id)
        }
      }
    } catch (err) {
      console.error('Card app login error', err)
      setAuthError(String(err))
    } finally {
      setAuthBusyApp(null)
    }
  }

  const primarySource =
    (project.sources ?? []).find((s) => s.platform === 'slack' && s.enabled !== false) ||
    project.sources?.[0] ||
    null

  const controlModalElement = (
    <ControlModalHost
      project={project}
      source={controlSource}
      setSource={setControlSource}
      setToast={() => undefined}
      restoreEmbedOnClose={false}
    />
  )

  // Dashboard brings its own scroll surface and width; the generic panel header
  // would repeat the project name above the freshness line.
  const channelPickerElement = channelPickerSourceId
    ? (() => {
        const pickerSource = (project.sources ?? []).find(
          (source) => source.id === channelPickerSourceId
        )
        if (!pickerSource) return null
        return (
          <SourceChannelPicker
            projectId={project.id}
            source={pickerSource}
            open={true}
            onClose={() => {
              setChannelPickerSourceId(null)
            }}
            onSaved={() => {
              void useDashboardStore.getState().loadSnapshot()
              setChannelPickerSourceId(null)
            }}
          />
        )
      })()
    : null
  return { view, summary, project, snapshot, nav, channels, syncing, onSync, onOpenSettings, onSelect, chatDraft, onConsumeChatDraft, centre, leftSidebar, rightSidebar, identity, title, desc, sel, profiles, targetProfile, authBusyApp, setAuthBusyApp, authError, setAuthError, slackViewMode, setSlackViewMode, cardAuthenticated, setCardAuthenticated, _cardAuth, setCardAuth, channelPickerSourceId, setChannelPickerSourceId, controlSource, setControlSource, splitMode, splitRatio, setSplitRatio, effectiveSlackTeamId, isSocialSelection, isEmbedActive, handleStartCardAppLogin, primarySource, controlModalElement, channelPickerElement }
}

export type ContentData = ReturnType<typeof useWorkspaceContent>
