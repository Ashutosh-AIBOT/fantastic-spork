// Everything the card dashboard computes from its snapshot, view and activity. The sections only draw.
import { isoMs } from './format'
import { useEffect, useState } from 'react'
import type { DashboardActivityMessage, DashboardAttentionItem, DashboardProject, DashboardProjectSnapshot } from '../../../../shared/dashboard-contract'
import { useProjectActivity } from '../../../../renderer/src/hooks/useProjectActivity'
import { dashboardApi } from '../../../../renderer/src/lib/dashboard-api'
import type { CardSummary, CardView } from '../card-view'
import { requestMessageJump } from '../jump-to-message'
import type { SelectionId } from '../workspace-nav'
import type { AppSettings } from '../../../../shared/ipc-contract'
import type { AppId } from '../../../../shared/types'


export interface DashboardPageProps {
  view: CardView
  summary: CardSummary
  project: DashboardProject
  snapshot: DashboardProjectSnapshot
  syncing: boolean
  onSync: () => void
  onOpenSettings: () => void
  onSelect: (selection: SelectionId) => void
  onOpenControl?: () => void
}

export function useDashboardData({ view, summary, project, snapshot, syncing, onSync, onOpenSettings, onSelect, onOpenControl }: DashboardPageProps) {
  const { centre, leftSidebar, rightSidebar } = view
  const [hasKey, setHasKey] = useState<boolean | null>(null)
  const insight = snapshot.insight ?? null
  const hasInsight = Boolean(insight)
  const metrics = snapshot.metrics
  const busy = syncing || snapshot.syncState === 'syncing'

  // App settings subscription for global defaults
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null)

  useEffect(() => {
    void window.api?.app?.getSettings?.().then((settings) => {
      if (settings) setAppSettings(settings)
    })
    const unsub = window.api?.app?.onSettingsChanged?.((settings) => {
      if (settings) setAppSettings(settings)
    })
    return () => {
      unsub?.()
    }
  }, [])

  // Effective card & section visibility (card override wins, otherwise global setting)
  const showAgentControl = (() => {
    const cardRule = project.dashboardRules?.cards?.agentControl ?? 'inherit'
    if (cardRule === 'on') return true
    if (cardRule === 'off') return false
    return Boolean(appSettings?.showDashboardAgentControl)
  })()

  const showActivityFeed = (() => {
    const cardRule = project.dashboardRules?.cards?.activityFeed ?? 'inherit'
    if (cardRule === 'on') return true
    if (cardRule === 'off') return false
    return appSettings?.showDashboardActivityFeed !== false
  })()

  const showAttention = (() => {
    const cardRule = project.dashboardRules?.cards?.attention ?? 'inherit'
    if (cardRule === 'on') return true
    if (cardRule === 'off') return false
    return appSettings?.showDashboardAttention !== false
  })()

  const showDecisionVault = (() => {
    const cardRule = project.dashboardRules?.cards?.decisionVault ?? 'inherit'
    if (cardRule === 'on') return true
    if (cardRule === 'off') return false
    return appSettings?.showDashboardDecisionVault !== false
  })()

  // Platform filtering state for Latest Messages feed
  const [platformFilter, setPlatformFilter] = useState<'all' | AppId>('all')

  // Live 5-second ticker ensures relative timestamps ("just now", "15s ago", "30s ago")
  // and latest messages re-query automatically without clicking any button
  const [, setTick] = useState(0)
  const [autoTick, setAutoTick] = useState(0)
  const [ipcTick, setIpcTick] = useState(0)

  useEffect(() => {
    if (!window.api?.dashboard?.onSnapshotChanged) return
    const off = window.api.dashboard.onSnapshotChanged(() => {
      setIpcTick((t) => t + 1)
    })
    return () => off()
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setAutoTick((t) => t + 1)
      setTick((t) => t + 1)
    }, 5_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let alive = true
    const refresh = (): void => {
      dashboardApi()
        .getProjectChatStatus(summary.projectId)
        .then((status) => {
          if (alive) setHasKey(status.hasKey)
        })
        .catch(() => undefined)
    }
    refresh()
    const off = dashboardApi().onConfigChanged(refresh)
    return () => {
      alive = false
      off()
    }
  }, [summary.projectId])

  const manual = typeof project.manualCompletion === 'number'
  const evidence = insight?.progressEvidence?.trim() ?? ''
  const estimate = !manual && insight && evidence ? Math.round(insight.progress) : null
  const progressValue = manual ? (project.manualCompletion ?? 0) : estimate
  const progressLabel = manual
    ? 'set by you'
    : estimate !== null
      ? 'agent estimate'
      : 'not stated in chat'

  const time = centre.visuals.timeElapsed
  const activityState = useProjectActivity(
    summary.projectId,
    `${snapshot.lastUpdatedAt}:${snapshot.totalMessageCount}:${ipcTick}:${autoTick}`
  )
  const activity = activityState.activity
  const waiting = metrics?.waiting
  const response = metrics?.ourResponse
  const lastContact = metrics?.lastClientContactAt ?? summary.lastClientAt
  const mood = rightSidebar.moodSignals
  const moodKnown = hasInsight && Boolean(mood.moodReason || mood.moodQuote)
  const trend = metrics?.moodTrend ?? []
  const attention = waiting?.items ?? []
  const newSince = metrics?.newSince
  const newTotal = newSince ? Object.values(newSince.counts).reduce((sum, n) => sum + n, 0) : 0

  const requirements = leftSidebar.requirements
  const latestRequirements = [...requirements]
    .sort((a, b) => isoMs(b.whenIso) - isoMs(a.whenIso))
    .slice(0, 3)

  const [deliverableOverrides, setDeliverableOverrides] = useState<
    Record<string, 'done' | 'in-progress' | 'pending' | 'not-started'>
  >({})

  const toggleDeliverable = (name: string, current: string): void => {
    const cycle: Record<string, 'done' | 'in-progress' | 'pending' | 'not-started'> = {
      'not-started': 'in-progress',
      pending: 'in-progress',
      'in-progress': 'done',
      done: 'not-started'
    }
    const next = cycle[current] || 'in-progress'
    setDeliverableOverrides((prev) => ({ ...prev, [name]: next }))
  }

  const rawDeliverables = leftSidebar.scopeDeliverables.deliverables
  const deliverables = rawDeliverables.map((d) => ({
    ...d,
    status: deliverableOverrides[d.name] || d.status
  }))
  const deliverableCounts = {
    done: deliverables.filter((d) => d.status === 'done').length,
    'in-progress': deliverables.filter((d) => d.status === 'in-progress').length,
    pending: deliverables.filter((d) => d.status === 'pending').length,
    'not-started': deliverables.filter((d) => d.status === 'not-started').length
  }

  const errorLine =
    snapshot.ourWorkspaceError ||
    (snapshot.syncState === 'error'
      ? 'The last sync failed. Showing the last data that arrived.'
      : null)

  const maxDay = Math.max(1, ...(metrics?.daily.map((d) => d.client + d.ours) ?? [0]))
  const daily = metrics?.daily ?? []
  const hasDaily = daily.some((day) => day.client + day.ours > 0)
  const totals14d = daily.reduce(
    (sum, day) => ({ client: sum.client + day.client, ours: sum.ours + day.ours }),
    { client: 0, ours: 0 }
  )
  const rawRecentMessages = activity?.recent ?? []
  const recentMessages = rawRecentMessages.filter((m) => {
    const p = m.platform ?? 'slack'
    const cardRule = project.dashboardRules?.platforms?.[p] ?? 'inherit'
    if (cardRule === 'off') return false
    if (cardRule === 'on') return true
    if (appSettings) {
      if (p === 'slack') return appSettings.showDashboardSlack !== false
      if (p === 'teams') return appSettings.showDashboardTeams !== false
      if (p === 'whatsapp') return appSettings.showDashboardWhatsApp !== false
    }
    return true
  })

  const platformCounts = {
    all: recentMessages.length,
    slack: recentMessages.filter((m) => (m.platform ?? 'slack') === 'slack').length,
    teams: recentMessages.filter((m) => m.platform === 'teams').length,
    whatsapp: recentMessages.filter((m) => m.platform === 'whatsapp').length
  }

  const displayMessages =
    platformFilter === 'all'
      ? recentMessages
      : recentMessages.filter((m) => (m.platform ?? 'slack') === platformFilter)
  const ballInCourt = activity?.ballInCourt ?? null
  const showPace = time.hasDates
  const showMood = trend.length >= 3

  const jumpToMessage = (message: DashboardActivityMessage): void => {
    requestMessageJump({
      projectId: summary.projectId,
      source: message.source,
      channelId: message.channelId,
      ts: message.ts
    })
    onSelect(
      (message.source === 'ours'
        ? `c:team:${message.channelId}`
        : `c:client:${message.channelId}`) as SelectionId
    )
  }

  const attentionRows = attention.slice(0, 5)
  const newSinceRows = newSince?.items.slice(0, 6) ?? []

  const openAttention = (item: DashboardAttentionItem): void => {
    if (!item.channelId) return
    const source = item.source ?? 'client'
    if (item.ts) {
      requestMessageJump({
        projectId: summary.projectId,
        source,
        channelId: item.channelId,
        ts: item.ts
      })
    }
    onSelect(
      (source === 'ours' ? `c:team:${item.channelId}` : `c:client:${item.channelId}`) as SelectionId
    )
  }

  const setupRows = [
    {
      key: 'sync',
      label: 'Client sync',
      done: snapshot.lastUpdatedAt !== null,
      action: 'Sync now',
      run: onSync
    },
    {
      key: 'channels',
      label: 'Client channels',
      done: project.monitors.length > 0,
      action: 'Set up',
      run: onOpenSettings
    },
    {
      key: 'ours',
      label: 'Our Slack channels',
      done: (project.ourSlackChannels?.length ?? 0) > 0,
      action: 'Set up',
      run: onOpenSettings
    },
    {
      key: 'dates',
      label: 'Project dates',
      done: Boolean(snapshot.effectiveDates.startDate && snapshot.effectiveDates.endDate),
      action: 'Add dates',
      run: onOpenSettings
    },
    {
      key: 'key',
      label: 'AI key',
      done: hasKey === true,
      action: 'Add key',
      run: onOpenSettings
    }
  ]
  const setupDone = setupRows.filter((row) => row.done).length

  return { view, summary, project, snapshot, syncing, onSync, onOpenSettings, onSelect, onOpenControl, centre, leftSidebar, rightSidebar, hasKey, setHasKey, insight, hasInsight, metrics, busy, appSettings, setAppSettings, showAgentControl, showActivityFeed, showAttention, showDecisionVault, platformFilter, setPlatformFilter, setTick, autoTick, setAutoTick, ipcTick, setIpcTick, manual, evidence, estimate, progressValue, progressLabel, time, activityState, activity, waiting, response, lastContact, mood, moodKnown, trend, attention, newSince, newTotal, requirements, latestRequirements, deliverableOverrides, setDeliverableOverrides, toggleDeliverable, rawDeliverables, deliverables, deliverableCounts, errorLine, maxDay, daily, hasDaily, totals14d, rawRecentMessages, recentMessages, platformCounts, displayMessages, ballInCourt, showPace, showMood, jumpToMessage, attentionRows, newSinceRows, openAttention, setupRows, setupDone }
}

export type DashboardData = ReturnType<typeof useDashboardData>
