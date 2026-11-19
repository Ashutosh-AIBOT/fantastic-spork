// IPC for the Slack data the settings screens read: workspaces of a profile, channels, channel history.
import { IpcChannels } from '../../../../../../shared/ipc-contract'
import type { ChannelHistoryPayload, ProfileIdPayload, WorkspacePayload } from '../../../../../../shared/types'
import { listChannels, listMessages } from '../api/slack-api-client'
import type { TokenStore } from '../api/token-store'

/** Registers one invoke handler for a channel. The app passes its own `handleInvoke`. */
export type SlackIpcHandle = <TPayload, TResult>(
  channel: string,
  handler: (payload: TPayload) => Promise<TResult> | TResult
) => void

export interface SlackDataIpcDeps {
  tokenStore: TokenStore
  handleInvoke: SlackIpcHandle
}

export function registerSlackDataIpc(deps: SlackDataIpcDeps): void {
  const { handleInvoke } = deps
  handleInvoke(IpcChannels.SlackWorkspacesForProfile, async (payload: ProfileIdPayload) => {
    return deps.tokenStore.listWorkspaces(payload.profileId)
  })

  handleInvoke(IpcChannels.SlackChannelsForWorkspace, async (payload: WorkspacePayload) => {
    // Pinned workspaces do not require Connect — return empty instead of throwing.
    const token = await deps.tokenStore.tryGet(payload.profileId, payload.teamId)
    if (!token) {
      return []
    }
    return listChannels(token)
  })

  handleInvoke(IpcChannels.SlackHistoryForChannel, async (payload: ChannelHistoryPayload) => {
    const token = await deps.tokenStore.tryGet(payload.profileId, payload.teamId)
    if (!token) {
      return []
    }
    return listMessages(token, payload.channelId, payload.limit)
  })
}
