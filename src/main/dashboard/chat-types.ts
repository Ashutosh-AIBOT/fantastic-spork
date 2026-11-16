import type { AppId } from '../../shared/types'
import type { WebContentsView } from 'electron'
import type { DashboardProjectActivity, DashboardSource } from '../../shared/dashboard-contract'
import type { AppSettings } from '../../shared/ipc-contract'
import type { DashboardDeltaStore, DashboardStoredMessage } from './delta-store'
import type { MonitorStore } from './monitor-store'

/** Minimal poller surface the chat service needs (fakeable in tests). */
export interface ChatPoller {
  authTest(token: string): Promise<{ valid: boolean; userId?: string; scopes?: string[]; error?: string }>
  usersList(token: string): Promise<Map<string, string>>
  postMessage(input: { token: string; channelId: string; text: string }): Promise<{ ts: string; channelId: string }>
}

export interface ChatServiceDeps {
  monitorStore: MonitorStore
  deltaStore: DashboardDeltaStore
  oauthTokenProvider: { tryGet(profileId: string, teamId: string): Promise<string | null> }
  /** v3 — the globally connected team workspace (read-only here). */
  teamWorkspace?: {
    getConnection(): Promise<{
      profileId: string
      teamId: string
      token: string | null
      channels: Array<{ channelId: string; channelName: string }>
    } | null>
  }
  /** Stored scopes from the OAuth workspace link (best effort). */
  oauthScopesProvider?: (profileId: string, teamId: string) => Promise<string[] | null>
  pollerFactory?: () => ChatPoller
  getAppSettings?: () => Promise<AppSettings>
  log?: (msg: string) => void
  now?: () => number
  getExistingBrowserView?: ViewByProfile
  getExistingCardView?: ViewByProject
  getOrCreateCardView?: ViewByProject
  findViewForApp?: (appId: AppId, projectId?: string, profileId?: string) => WebContentsView | null
}

export type ViewByProfile = (profileId: string, appId: AppId) => WebContentsView | null
export type ViewByProject = (projectId: string, appId: AppId) => WebContentsView | null

/** One workspace the chat panel can read: the card's own, or ours. */
export interface ChatWorkspace {
  source: DashboardSource
  profileId: string
  teamId: string
  token: string | null
  monitors: Array<{ channelId: string; channelName: string }>
}

export interface ChatRow {
  msg: DashboardStoredMessage
  channelId: string
  channelName: string
}

export interface ChatWorkspaceContext {
  at: number
  names: Map<string, string>
  selfUserId: string | null
  scopes: string[] | null
}

export type ActivityCacheEntry = { at: number; value: DashboardProjectActivity }
