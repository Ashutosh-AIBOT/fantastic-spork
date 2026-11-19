import type {
  DashboardChatPage,
  DashboardChatQueryPayload,
  DashboardChatTokenStatus,
  DashboardProject,
  DashboardProjectActivity,
  DashboardSendMessagePayload,
  DashboardSendMessageResult,
  DashboardSource
} from '../../shared/dashboard-contract'
import type { AppSettings } from '../../shared/ipc-contract'
import type { DashboardDeltaStore } from './delta-store'
import type { MonitorStore } from './monitor-store'
import { SlackPoller } from '../../All-Scrapping/suites-collection/full-control/slack'
import { MISSING_SCOPE_MESSAGE, NOT_CONNECTED_MESSAGE } from '../../All-Scrapping/suites-collection/full-control/slack'
import {
  ACTIVITY_CACHE_TTL_MS,
  emptyActivity,
  fetchProjectActivity
} from './chat-activity'
import { resolveProjectMessageSources } from './message-sources'
import type { ChatPoller, ChatServiceDeps, ChatWorkspace, ChatWorkspaceContext, ViewByProfile, ViewByProject } from './chat-types'
import { sendChatMessage, type ChatSendEnv } from './chat-send'
import { chatTokenStatus, loadChatMessages, toChatMessage } from './chat-read'

export type { ChatPoller, ChatServiceDeps, ChatRow, ChatWorkspaceContext } from './chat-types'

const CONTEXT_TTL_MS = 5 * 60_000

export { MISSING_SCOPE_MESSAGE, NOT_CONNECTED_MESSAGE }

export { selectChatPage } from './chat-read'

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
  private readonly getExistingBrowserView?: ViewByProfile
  private readonly getExistingCardView?: ViewByProject
  private readonly getOrCreateCardView?: ViewByProject
  private readonly findViewForApp?: NonNullable<ChatServiceDeps['findViewForApp']>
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

  /** Slack token health for the Settings section (see chat-read/token-status). */
  async chatTokenStatus(projectId: string): Promise<DashboardChatTokenStatus> {
    return chatTokenStatus(
      { projectFor: (id) => this.projectFor(id), tokenFor: (p) => this.tokenFor(p), scopesFor: (p, t) => this.scopesFor(p, t) },
      projectId
    )
  }

  async loadMessages(payload: DashboardChatQueryPayload): Promise<DashboardChatPage> {
    return loadChatMessages(this.sendEnv(), payload)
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
      toChatMessage,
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
