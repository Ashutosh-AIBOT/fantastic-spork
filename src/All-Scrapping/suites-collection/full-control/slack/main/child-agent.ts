import { parseAddress, type A2ARequest } from '../../../../../shared/a2a'
import { SLACK_INTENT_PERMISSION, findAccess, isSlackIntent, type SlackChannelAccess } from '../shared/permissions'
import type { SlackPort } from './port'

export interface SlackResult {
  status: 'ok' | 'denied' | 'error'
  result?: unknown
  reason?: string
}

const MAX_TEXT = 4000
const denied = (reason: string): SlackResult => ({ status: 'denied', reason })
const arg = (r: A2ARequest, k: string): string => (typeof r.args[k] === 'string' ? (r.args[k] as string).trim() : '')

/** The Slack agent of one card: answers A2A requests from Xomni, checking permissions before touching Slack. */
export function createSlackChildAgent(port: SlackPort) {
  return async function handle(request: A2ARequest, signal: AbortSignal): Promise<SlackResult> {
    const cardId = parseAddress(request.to)?.cardId
    if (!cardId) return { status: 'error', reason: 'The request has no valid Slack agent address.' }
    if (!isSlackIntent(request.intent)) return { status: 'error', reason: `The Slack agent does not know "${request.intent}".` }
    const needed = SLACK_INTENT_PERMISSION[request.intent]
    if (request.permission !== needed) return denied(`"${request.intent}" needs the "${needed}" permission.`)
    const channels = await port.channels(cardId)
    if (request.intent === 'list_channels') {
      return { status: 'ok', result: channels.filter((c) => c.agentRead || c.agentWrite).map(({ id, name, agentRead, agentWrite }) => ({ id, name, agentRead, agentWrite })) }
    }
    const channel = findAccess(channels, arg(request, 'channel'))
    if (!channel) return { status: 'error', reason: `Channel "${arg(request, 'channel')}" is not watched by this card.` }
    return request.intent === 'send_message' ? send(port, cardId, channel, arg(request, 'text'), signal) : read(port, cardId, channel, request, signal)
  }
}

async function send(port: SlackPort, cardId: string, channel: SlackChannelAccess, text: string, signal: AbortSignal): Promise<SlackResult> {
  if (!channel.agentWrite) return denied(`Agent write permission is disabled for #${channel.name}.`)
  if (!text) return { status: 'error', reason: 'There is no message text to send.' }
  if (text.length > MAX_TEXT) return { status: 'error', reason: `Slack messages are limited to ${MAX_TEXT} characters.` }
  const res = await port.send(cardId, channel.id, text, signal)
  if (res.ok) return { status: 'ok', result: { channelId: channel.id, channelName: channel.name, ts: res.ts } }
  return res.code === 'permission_denied' ? denied(res.error ?? 'Permission denied.') : { status: 'error', reason: res.error ?? 'Slack did not accept the message.' }
}

async function read(port: SlackPort, cardId: string, channel: SlackChannelAccess, request: A2ARequest, signal: AbortSignal): Promise<SlackResult> {
  if (!channel.agentRead) return denied(`Agent read permission is disabled for #${channel.name}.`)
  const limit = Math.min(Math.max(1, Number(request.args.limit) || 5), 20)
  const messages = await port.read(cardId, channel.id, limit, signal)
  return { status: 'ok', result: { channelId: channel.id, channelName: channel.name, messages } }
}
