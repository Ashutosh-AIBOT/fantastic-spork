import type { SlackChannelAccess } from '../shared/permissions'

export interface SlackSendResult {
  ok: boolean
  ts?: string
  error?: string
  /** `permission_denied` means the app refused for permission reasons. */
  code?: string
}

export interface SlackMessage {
  user: string
  text: string
  ts: string
}

/** Everything the Slack agent needs from the app. The shell provides it; the suite never imports the shell. */
export interface SlackPort {
  channels(cardId: string): Promise<SlackChannelAccess[]>
  send(cardId: string, channelId: string, text: string, signal: AbortSignal): Promise<SlackSendResult>
  read(cardId: string, channelId: string, limit: number, signal: AbortSignal): Promise<SlackMessage[]>
}
