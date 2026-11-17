// SlackApiClient: the direct Web API engine (token + cookie). Each method hands one job to its own file.
import type { SlackSessionCredentials } from '../reader/session-token-extractor'
import { callSlackApi } from './api-call'
import { listWorkspaceChannels } from './channels'
import { fetchChannelMessages } from './history'
import { fetchThreadReplies, postChannelMessage } from './replies-post'
import type {
  DirectApiChannelOptions,
  DirectApiFetchResult,
  DiscoveredSlackChannel,
  SlackApiCall,
  SlackStoredMessage
} from './types'
import { loadWorkspaceUsers, resolveUserName } from './users'

export class SlackApiClient {
  private readonly credentials: SlackSessionCredentials

  constructor(credentials: SlackSessionCredentials) {
    this.credentials = credentials
  }

  private readonly fetchApi: SlackApiCall = (method, params, signal) =>
    callSlackApi(this.credentials, method, params, signal)

  loadWorkspaceUsers(signal?: AbortSignal): Promise<Map<string, string>> {
    return loadWorkspaceUsers((m, p, s) => this.fetchApi(m, p, s), signal)
  }

  resolveUserName(userId: string, signal?: AbortSignal): Promise<string> {
    return resolveUserName((m, p, s) => this.fetchApi(m, p, s), userId, signal)
  }

  listWorkspaceChannels(signal?: AbortSignal): Promise<DiscoveredSlackChannel[]> {
    return listWorkspaceChannels((m, p, s) => this.fetchApi(m, p, s), (s) => this.loadWorkspaceUsers(s), signal)
  }

  fetchChannelMessages(options: DirectApiChannelOptions): Promise<DirectApiFetchResult> {
    return fetchChannelMessages((m, p, s) => this.fetchApi(m, p, s), options)
  }

  fetchThreadReplies(channelId: string, threadTs: string, signal?: AbortSignal): Promise<SlackStoredMessage[]> {
    return fetchThreadReplies((m, p, s) => this.fetchApi(m, p, s), channelId, threadTs, signal)
  }

  postChannelMessage(
    channelId: string,
    text: string,
    signal?: AbortSignal
  ): Promise<{ ok: boolean; ts?: string; error?: string }> {
    return postChannelMessage((m, p, s) => this.fetchApi(m, p, s), channelId, text, signal)
  }
}
