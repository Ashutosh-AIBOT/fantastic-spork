// SlackPoller: Slack API polling for the dashboard sync (history, post, auth.test, users). Token-only, no cookie.
import { callApi, callApiDetailed } from './call-api'
import { fetchHistoryPages } from './history'
import type { AuthTestResponse, PollFetchResult, PostMessageResponse, UsersListResponse } from './types'

export interface SlackPollerOptions {
  baseUrl?: string
  draftPage?: <T>(url: string, token: string, params: Record<string, string>) => Promise<T>
}

export class SlackPoller {
  private readonly baseUrl: string
  /** Workspace base URL per token, so permalinks cost one auth.test per token. */
  private readonly teamUrlCache = new Map<string, string | null>()

  constructor(options: SlackPollerOptions = {}) {
    this.baseUrl = options.baseUrl ?? 'https://slack.com/api/'
  }

  /**
   * Fetch messages newer than afterTs, following pagination up to a safety cap,
   * expanding the newest threads so replies are not invisible to the agent.
   * Every message carries its workspace permalink when Slack reported one.
   */
  async fetchHistory(input: {
    token: string
    channelId: string
    afterTs?: string
    limit?: number
  }): Promise<PollFetchResult> {
    if (this.baseUrl.startsWith('http://_FAKE')) return { messages: [], hasMore: false }
    const teamUrl = await this.teamUrl(input.token)
    return fetchHistoryPages(input, teamUrl)
  }

  /** auth.test once per token; a failure only means "no permalinks". */
  private async teamUrl(token: string): Promise<string | null> {
    if (this.teamUrlCache.has(token)) return this.teamUrlCache.get(token) ?? null
    try {
      const res = await callApi<AuthTestResponse>('auth.test', token, {})
      const url = res.url ?? null
      this.teamUrlCache.set(token, url)
      return url
    } catch {
      this.teamUrlCache.set(token, null)
      return null
    }
  }

  /** Post a reply as the token owner (needs the chat:write scope). */
  async postMessage(input: {
    token: string
    channelId: string
    text: string
  }): Promise<{ ts: string; channelId: string }> {
    if (this.baseUrl.startsWith('http://_FAKE')) {
      return { ts: `${Date.now()}.000000`, channelId: input.channelId }
    }
    const res = await callApi<PostMessageResponse>('chat.postMessage', input.token, {
      channel: input.channelId,
      text: input.text
    })
    if (!res.ts) throw new Error('slack chat.postMessage: missing ts')
    return { ts: res.ts, channelId: res.channel ?? input.channelId }
  }

  async authTest(token: string): Promise<{
    valid: boolean
    teamId?: string
    teamName?: string
    userName?: string
    userId?: string
    scopes?: string[]
    error?: string
  }> {
    if (this.baseUrl.startsWith('http://_FAKE')) {
      return { valid: true, teamId: 'FAKE_TEAM', teamName: 'Fake Team' }
    }
    const { body: res, scopes } = await callApiDetailed<AuthTestResponse>('auth.test', token, {})
    return {
      valid: true,
      teamId: res.team_id,
      teamName: res.team,
      userName: res.user,
      userId: res.user_id,
      scopes: scopes ?? res.scopes,
      error: undefined
    }
  }

  /** real/display name map for a workspace — used to label prompts. */
  async usersList(token: string): Promise<Map<string, string>> {
    if (this.baseUrl.startsWith('http://_FAKE')) return new Map()
    const map = new Map<string, string>()
    try {
      const res = await callApi<UsersListResponse>('users.list', token, { limit: '200' })
      for (const m of res.members ?? []) {
        const name =
          m.profile?.display_name || m.profile?.real_name || m.real_name || m.name || m.id
        if (m.id) map.set(m.id, name)
      }
    } catch {
      // name mapping is best-effort; raw IDs still work downstream
    }
    return map
  }
}
