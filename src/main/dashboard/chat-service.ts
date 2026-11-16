import type { WebContentsView } from 'electron'
import type {
  DashboardChatMessage,
  DashboardChatPage,
  DashboardChatQueryPayload,
  DashboardChatTokenStatus,
  DashboardProject,
  DashboardProjectActivity,
  DashboardSendMessagePayload,
  DashboardSendMessageResult,
  DashboardSource,
  ProjectSource
} from '../../shared/dashboard-contract'
import type { AppSettings } from '../../shared/ipc-contract'
import type { DashboardDeltaStore, DashboardStoredMessage } from './delta-store'
import { compareTs } from './delta-store'
import type { MonitorStore } from './monitor-store'
import { maskKey } from './ai-settings-store'
import { SlackPoller } from './slack-poller'
import { MISSING_SCOPE_MESSAGE, NOT_CONNECTED_MESSAGE } from './slack-send-errors'
import {
  ACTIVITY_CACHE_TTL_MS,
  emptyActivity,
  fetchProjectActivity
} from './chat-activity'
import { resolveProjectMessageSources } from './message-sources'
import { slackUserCache } from './slack-api-client'
import type { ChatPoller, ChatRow, ChatServiceDeps, ChatWorkspace, ChatWorkspaceContext } from './chat-types'
import { sendChatMessage, type ChatSendEnv } from './chat-send'

export type { ChatPoller, ChatServiceDeps, ChatRow, ChatWorkspaceContext } from './chat-types'

const DEFAULT_LIMIT = 50
const MAX_LIMIT = 200
const CONTEXT_TTL_MS = 5 * 60_000

export { MISSING_SCOPE_MESSAGE, NOT_CONNECTED_MESSAGE }

/** Rows must be sorted ascending by ts. Returns the newest `limit` older-than-`beforeTs` slice. */
export function selectChatPage(
  rows: ChatRow[],
  beforeTs: string | undefined,
  limit: number
): { page: ChatRow[]; hasMore: boolean; nextBeforeTs: string | null } {
  const filtered = beforeTs ? rows.filter((row) => compareTs(row.msg.ts, beforeTs) < 0) : rows
  const page = filtered.slice(-limit)
  const hasMore = filtered.length > page.length
  return {
    page,
    hasMore,
    nextBeforeTs: hasMore && page.length > 0 ? page[0].msg.ts : null
  }
}

function isoFromTs(ts: string): string {
  const seconds = Number(ts)
  return Number.isFinite(seconds)
    ? new Date(seconds * 1000).toISOString()
    : new Date().toISOString()
}

function isDisplayable(msg: DashboardStoredMessage): boolean {
  if (!msg.text || !msg.text.trim()) return false
  return !(
    msg.subtype === 'message_changed' ||
    msg.subtype === 'message_deleted' ||
    msg.subtype === 'channel_join' ||
    msg.subtype === 'channel_leave'
  )
}

/**
 * Local Slack chat for one project: reads the delta store (JSON per channel) and
 * posts replies with chat.postMessage. The only writable surface in the dashboard.
 */
export class DashboardChatService {
  private readonly monitorStore: MonitorStore
  private readonly deltaStore: DashboardDeltaStore
  private readonly oauthTokenProvider: ChatServiceDeps['oauthTokenProvider']
  private readonly teamWorkspace: ChatServiceDeps['teamWorkspace']
  private readonly oauthScopesProvider?: ChatServiceDeps['oauthScopesProvider']
  private readonly pollerFactory: () => ChatPoller
  private readonly getAppSettings?: () => Promise<AppSettings>
  private readonly log: (msg: string) => void
  private readonly now: () => number
  private readonly getExistingBrowserView?: (profileId: string, appId: any) => WebContentsView | null
  private readonly getExistingCardView?: (projectId: string, appId: any) => WebContentsView | null
  private readonly getOrCreateCardView?: (projectId: string, appId: any) => WebContentsView | null
  private readonly findViewForApp?: (appId: any, projectId?: string, profileId?: string) => WebContentsView | null
  private readonly contextCache = new Map<string, ChatWorkspaceContext>()
  private readonly activityCache = new Map<string, { at: number; value: DashboardProjectActivity }>()

  constructor(deps: ChatServiceDeps) {
    this.monitorStore = deps.monitorStore
    this.deltaStore = deps.deltaStore
    this.oauthTokenProvider = deps.oauthTokenProvider
    this.teamWorkspace = deps.teamWorkspace
    this.oauthScopesProvider = deps.oauthScopesProvider
    this.pollerFactory = deps.pollerFactory ?? ((): ChatPoller => new SlackPoller())
    this.getAppSettings = deps.getAppSettings
    this.log = deps.log ?? ((): void => undefined)
    this.now = deps.now ?? ((): number => Date.now())
    this.getExistingBrowserView = deps.getExistingBrowserView
    this.getExistingCardView = deps.getExistingCardView
    this.getOrCreateCardView = deps.getOrCreateCardView
    this.findViewForApp = deps.findViewForApp
  }

  private async projectFor(projectId: string): Promise<DashboardProject | null> {
    const projects = await this.monitorStore.listProjects()
    return projects.find((p) => p.id === projectId) ?? null
  }

  private async tokenFor(project: DashboardProject): Promise<string | null> {
    if (project.tokenSource === 'manual') {
      if (!project.manualTokenKey) return null
      return this.monitorStore.getManualToken(project.manualTokenKey)
    }
    return this.oauthTokenProvider.tryGet(project.profileId, project.teamId)
  }

  /**
   * Token for ONE workspace. A source in a different workspace than the project's own must
   * use that workspace's token, never the project's (Slack answers channel_not_found).
   */
  private async tokenForWorkspace(
    project: DashboardProject,
    profileId: string | undefined,
    teamId: string | undefined
  ): Promise<string | null> {
    const isOtherWorkspace =
      project.tokenSource !== 'manual' &&
      /^T[A-Z0-9]+$/.test(teamId ?? '') &&
      (teamId !== project.teamId || (profileId ?? project.profileId) !== project.profileId)
    if (!isOtherWorkspace) return this.tokenFor(project)
    return this.oauthTokenProvider.tryGet(profileId ?? project.profileId, teamId as string)
  }

  /** Resolve the workspace a panel is reading: the card's own, or our team's. */
  private async workspaceFor(
    project: DashboardProject,
    source: DashboardSource,
    owningSourceId?: string
  ): Promise<ChatWorkspace | null> {
    if (source === 'ours') {
      if (this.teamWorkspace) {
        const connection = await this.teamWorkspace.getConnection()
        if (connection) {
          return {
            source: 'ours',
            profileId: connection.profileId,
            teamId: connection.teamId,
            token: connection.token,
            monitors: connection.channels
          }
        }
      }
      const resolved = resolveProjectMessageSources(project)
      const matchingSource = resolved.find((w) => w.role === 'ours')
      if (!matchingSource) return null
      const roleMonitors = matchingSource.channels.map((c) => ({
        channelId: c.channelId,
        channelName: c.channelName
      }))
      return {
        source: 'ours',
        profileId: matchingSource.profileId ?? project.profileId,
        teamId: matchingSource.teamId ?? project.teamId,
        token: await this.tokenForWorkspace(project, matchingSource.profileId, matchingSource.teamId),
        monitors: roleMonitors
      }
    }

    const resolved = resolveProjectMessageSources(project)
    const matchingSource =
      resolved.find((w) => owningSourceId && w.projectSourceId === owningSourceId) ??
      resolved.find((w) => w.role === source) ??
      resolved[0]
    const roleMonitors = resolved
      .filter((w) => w.role === source)
      .flatMap((w) => w.channels.map((c) => ({ channelId: c.channelId, channelName: c.channelName })))
    const allMonitors = roleMonitors.length > 0
      ? roleMonitors
      : resolved.flatMap((w) => w.channels.map((c) => ({ channelId: c.channelId, channelName: c.channelName })))
    if (allMonitors.length === 0 && project.monitors.length > 0) {
      allMonitors.push(...project.monitors.map((m) => ({ channelId: m.channelId, channelName: m.channelName })))
    }

    return {
      source: 'client',
      profileId: matchingSource?.profileId ?? project.profileId,
      teamId: matchingSource?.teamId ?? project.teamId,
      token: await this.tokenForWorkspace(project, matchingSource?.profileId, matchingSource?.teamId),
      monitors: allMonitors
    }
  }

  /** Best-effort names + token owner + scopes, cached per workspace for 5 minutes. */
  private async workspaceContext(
    project: DashboardProject,
    token: string,
    identity?: { profileId: string; teamId: string; label?: string }
  ): Promise<ChatWorkspaceContext> {
    const profileId = identity?.profileId ?? project.profileId
    const teamId = identity?.teamId ?? project.teamId
    const label = identity?.label ?? project.name
    const key = `${profileId}:${teamId}`
    const cached = this.contextCache.get(key)
    const now = this.now()
    if (cached && now - cached.at < CONTEXT_TTL_MS) return cached

    const poller = this.pollerFactory()
    let names = new Map<string, string>()
    let selfUserId: string | null = null
    let scopes: string[] | null = null

    try {
      const auth = await poller.authTest(token)
      selfUserId = auth.userId ?? null
      scopes = Array.isArray(auth.scopes) ? auth.scopes : null
    } catch (err) {
      this.log(`[dashboard] chat auth.test failed for ${label}: ${String(err)}`)
    }
    try {
      names = await poller.usersList(token)
    } catch (err) {
      this.log(`[dashboard] chat users.list failed for ${label}: ${String(err)}`)
    }

    const context: ChatWorkspaceContext = { at: now, names, selfUserId, scopes }
    this.contextCache.set(key, context)
    return context
  }

  /**
   * OAuth links store the scopes granted at connect time. Slack's auth.test does
   * not report scopes for manual tokens, so those are only validated by Slack on
   * chat.postMessage and mapped to `missing_scope` below.
   */
  private async scopesFor(project: DashboardProject, token: string): Promise<string[] | null> {
    if (project.tokenSource === 'oauth' && this.oauthScopesProvider) {
      try {
        const stored = await this.oauthScopesProvider(project.profileId, project.teamId)
        if (stored && stored.length > 0) return stored
      } catch {
        // fall through to auth.test
      }
    }
    try {
      const context = await this.workspaceContext(project, token)
      return context.scopes
    } catch {
      return null
    }
  }

  /**
   * Slack token health for the Settings section: connection, granted scopes
   * (best effort — auth.test omits them for some token types) and whether
   * chat.postMessage replies are possible.
   */
  async chatTokenStatus(projectId: string): Promise<DashboardChatTokenStatus> {
    const project = await this.projectFor(projectId)
    if (!project) {
      return {
        connected: false,
        source: 'none',
        teamName: null,
        maskedToken: null,
        scopes: null,
        canSend: null,
        missingWriteScope: false
      }
    }
    const source = project.tokenSource === 'manual' ? 'manual' : 'oauth'
    const teamName = project.teamName ?? project.teamId ?? null
    const token = await this.tokenFor(project)
    if (!token) {
      return {
        connected: false,
        source,
        teamName,
        maskedToken: null,
        scopes: null,
        canSend: false,
        missingWriteScope: false
      }
    }
    const scopes = await this.scopesFor(project, token)
    const canSend = scopes === null ? null : scopes.includes('chat:write')
    return {
      connected: true,
      source,
      teamName,
      maskedToken: maskKey(token),
      scopes,
      canSend,
      missingWriteScope: canSend === false
    }
  }

  private toChatMessage(
    project: DashboardProject,
    row: { channelId: string; channelName: string },
    msg: DashboardStoredMessage,
    context: ChatWorkspaceContext | null,
    source: DashboardSource
  ): DashboardChatMessage {
    const rawUser = msg.user ?? ''
    const isSlackId = /^U[A-Z0-9_]+$/.test(rawUser)
    const selfUserId = project.selfUserId ?? context?.selfUserId ?? null
    const text = msg.text ?? ''
    const hasAutoReplyText = Boolean(
      text &&
        (text.includes('Thanks for reaching out') ||
          text.includes('Thanks for mentioning me') ||
          text.includes('I received your message') ||
          text.includes('reviewing this and will get back to you'))
    )
    const isExplicitMine = rawUser === 'You' || rawUser === 'me' || rawUser === 'bot' || hasAutoReplyText
    const isMine = Boolean(isExplicitMine || (selfUserId && rawUser === selfUserId))
    const resolved =
      context?.names.get(rawUser) ||
      slackUserCache.get(rawUser) ||
      (!isSlackId && rawUser && rawUser !== 'me' ? rawUser : undefined)
    const fallbackName = project.name?.includes('Ashutosh') ? 'Ashutosh' : (rawUser && rawUser !== 'me' ? rawUser : 'Contact')
    const finalUserName = isMine
      ? hasAutoReplyText
        ? 'Cosmic AI'
        : 'Me'
      : (resolved || fallbackName)

    return {
      ts: msg.ts,
      channelId: row.channelId,
      channelName: row.channelName,
      userId: isMine ? (selfUserId || 'me') : rawUser,
      userName: finalUserName,
      source,
      text,
      atIso: isoFromTs(msg.ts),
      isMine
    }
  }

  async loadMessages(payload: DashboardChatQueryPayload): Promise<DashboardChatPage> {
    const project = await this.projectFor(payload.projectId)
    if (!project) return { messages: [], nextBeforeTs: null, hasMore: false }

    const source = payload.source ?? 'client'
    const workspace = await this.workspaceFor(project, source)
    if (!workspace) return { messages: [], nextBeforeTs: null, hasMore: false }

    const targetQuery = (payload.channelId || '').trim()
    const cleanTarget = targetQuery.replace(/^[#@]+/, '').toLowerCase()

    let monitors = targetQuery
      ? workspace.monitors.filter((m) => {
          if (m.channelId === targetQuery) return true
          if (m.channelName === targetQuery) return true
          const cleanMName = m.channelName.replace(/^[#@]+/, '').toLowerCase()
          const cleanMId = m.channelId.replace(/^[#@]+/, '').toLowerCase()
          return (
            cleanMName === cleanTarget ||
            cleanMId === cleanTarget ||
            cleanMName.replace(/\s*\(?you\)?$/i, '') === cleanTarget ||
            cleanTarget.replace(/\s*\(?you\)?$/i, '') === cleanMName
          )
        })
      : workspace.monitors

    const findSourceForChannel = (chId: string, chName?: string): ProjectSource | undefined => {
      const cIdLower = chId.toLowerCase()
      const cNameLower = (chName || '').toLowerCase()
      return (project.sources ?? []).find((s) =>
        (s.channels ?? []).some((c) => {
          const id = c.id.toLowerCase()
          const name = c.name.toLowerCase()
          return (
            id === cIdLower ||
            name === cIdLower ||
            (cNameLower && (id === cNameLower || name === cNameLower))
          )
        })
      )
    }

    const loadDeltaForChannel = async (channelId: string, channelName?: string) => {
      const src = findSourceForChannel(channelId, channelName)
      const targetProfileId = src?.profileId || workspace.profileId
      let targetTeamId = src?.workspaceId || workspace.teamId
      if (!targetTeamId && src?.platform === 'whatsapp') targetTeamId = 'default'
      if (!targetTeamId && src?.platform === 'teams') targetTeamId = 'teams-home'

      let delta = await this.deltaStore.load(targetProfileId, targetTeamId, channelId)
      if (!delta && src?.platform === 'whatsapp') {
        const alt = targetTeamId === 'default' ? 'whatsapp-web' : 'default'
        delta = await this.deltaStore.load(targetProfileId, alt, channelId)
      }
      if (!delta && src?.platform === 'teams') {
        const alt = targetTeamId === 'teams-home' ? 'default' : 'teams-home'
        delta = await this.deltaStore.load(targetProfileId, alt, channelId)
      }
      return delta
    }

    if (targetQuery && monitors.length === 0) {
      const directDelta = await loadDeltaForChannel(targetQuery)
      if (directDelta) {
        monitors = [{ channelId: targetQuery, channelName: directDelta.channel.name || targetQuery }]
      } else {
        const fuzzyMatch = workspace.monitors.find((m) => {
          const cName = m.channelName.replace(/^[#@]+/, '').toLowerCase()
          return cName.includes(cleanTarget) || cleanTarget.includes(cName)
        })
        if (fuzzyMatch) {
          monitors = [fuzzyMatch]
        }
      }
    }

    const rows: ChatRow[] = []
    for (const monitor of monitors) {
      const delta = await loadDeltaForChannel(monitor.channelId, monitor.channelName)
      for (const msg of delta?.messages ?? []) {
        if (!isDisplayable(msg)) continue
        rows.push({
          msg,
          channelId: monitor.channelId,
          channelName: monitor.channelName
        })
      }
    }
    rows.sort((a, b) => compareTs(a.msg.ts, b.msg.ts))

    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(payload.limit ?? DEFAULT_LIMIT)))
    const { page, hasMore, nextBeforeTs } = selectChatPage(rows, payload.beforeTs, limit)

    let context: ChatWorkspaceContext | null = null
    try {
      if (workspace.token)
        context = await this.workspaceContext(project, workspace.token, {
          profileId: workspace.profileId,
          teamId: workspace.teamId
        })
    } catch {
      // names fall back to Slack ids
    }

    return {
      messages: page.map((row) => this.toChatMessage(project, row, row.msg, context, source)),
      nextBeforeTs,
      hasMore
    }
  }

  /**
   * Deterministic 14-day activity for the Dashboard centre. Reads stored deltas
   * across all active sources (Slack, Teams, WhatsApp), filtered by project dashboard
   * rules & global preferences. Bounded to the window, capped per channel, and cached for 60s.
   */
  async projectActivity(projectId: string): Promise<DashboardProjectActivity> {
    if (typeof projectId !== 'string' || !projectId.trim()) return emptyActivity()

    const now = this.now()
    const cached = this.activityCache.get(projectId)
    if (cached && now - cached.at < ACTIVITY_CACHE_TTL_MS) return cached.value

    const project = await this.projectFor(projectId)
    if (!project) return emptyActivity()

    const teamWorkspaceConnection = this.teamWorkspace ? await this.teamWorkspace.getConnection() : null
    const appSettings = this.getAppSettings ? await this.getAppSettings() : null

    const value = await fetchProjectActivity({
      now,
      project,
      deltaStore: this.deltaStore,
      teamWorkspaceConnection,
      appSettings,
      getToken: (p) => this.tokenFor(p),
      getWorkspaceContext: (p, t, id) => this.workspaceContext(p, t, id)
    })

    this.activityCache.set(projectId, { at: now, value })
    return value
  }

  /**
   * Invalidate cached project activity so the UI re-fetches latest messages immediately.
   */
  invalidateActivityCache(projectId?: string): void {
    if (projectId) {
      this.activityCache.delete(projectId)
    } else {
      this.activityCache.clear()
    }
  }

  async sendMessage(payload: DashboardSendMessagePayload): Promise<DashboardSendMessageResult> {
    return sendChatMessage(this.sendEnv(), payload)
  }

  /** What sending needs from this service, looked up at call time (so tests can swap pieces). */
  private sendEnv(): ChatSendEnv {
    return {
      projectFor: (id) => this.projectFor(id),
      workspaceFor: (project, source, owningSourceId) => this.workspaceFor(project, source, owningSourceId),
      workspaceContext: (project, token, identity) => this.workspaceContext(project, token, identity),
      scopesFor: (project, token) => this.scopesFor(project, token),
      pollerFactory: () => this.pollerFactory(),
      deltaStore: this.deltaStore,
      log: (msg) => this.log(msg),
      toChatMessage: (project, row, msg, context, source) => this.toChatMessage(project, row, msg, context, source),
      invalidateActivityCache: (id) => this.invalidateActivityCache(id),
      views: {
        find: this.findViewForApp,
        existingBrowser: this.getExistingBrowserView,
        existingCard: this.getExistingCardView,
        orCreateCard: this.getOrCreateCardView
      }
    }
  }
}
