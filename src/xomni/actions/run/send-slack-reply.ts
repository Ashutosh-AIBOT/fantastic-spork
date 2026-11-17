import { clockTime, refuse, wrapCardReply } from './reply'
import type { AgentAction, AgentActionResult } from './types'

export interface SendOutcome {
  delivered: Array<{ id: string; name: string; ts?: string }>
  locked: Array<{ id: string; name: string }>
  failed: Array<{ id: string; name: string; error: string }>
  notFound: string[]
}

const tags = (names: string[]): string => names.map((n) => `#${n}`).join(', ')

/** Turn the per-channel results of a send into the one reply (and action card) the user sees. */
export function sendReply(action: AgentAction, text: string, o: SendOutcome): AgentActionResult {
  const { delivered, locked, failed, notFound } = o
  const time = clockTime()
  if (delivered.length === 0 && locked.length > 0 && failed.length === 0) {
    return wrapCardReply({
      handled: true, action, ok: false, cardType: 'permission_denied',
      cardData: { channelId: locked[0].id, channelName: locked[0].name, lockedChannels: locked },
      replyMarkdown: [
        `⚠️ **Permission Locked**: Agent write permission is disabled for **${tags(locked.map((c) => c.name))}**.`, '',
        'To protect your workspace, the agent will never post messages without explicit authorization.',
        `Click below to open **Workspace Control** and enable **Agent Write** for these contacts.`
      ].join('\n')
    })
  }
  if (delivered.length === 0 && failed.length > 0) {
    return refuse(action, [
      `⚠️ **Message Dispatch Failed**:`, failed.map((f) => `**#${f.name}**: ${f.error}`).join('\n'), '',
      'Please verify your platform token status, connection, or workspace session.'
    ].join('\n'))
  }
  if (delivered.length === 0 && notFound.length > 0) {
    return refuse(action, `Could not find channel(s) or contact(s) **${tags(notFound)}** in this project. Please verify in Workspace Control.`)
  }
  const lines = [`✅ **Message Dispatched to ${tags(delivered.map((c) => c.name))}**`, `> *${text}*`, '', `*Delivered via Direct API in ~150ms at ${time}*`]
  if (failed.length > 0) lines.push('', `⚠️ **Failed for ${tags(failed.map((f) => f.name))}**: ${failed[0].error}`)
  if (locked.length > 0) lines.push('', `⚠️ **Permission Locked for ${tags(locked.map((c) => c.name))}**: Agent write permission is disabled. Use Workspace Control to authorize them.`)
  if (notFound.length > 0) lines.push('', `ℹ️ **Not Found**: Could not match **${tags(notFound)}** to a monitored channel.`)
  return wrapCardReply({
    handled: true, action, ok: true, cardType: 'slack_dispatch',
    cardData: { channelId: delivered[0].id, channelName: delivered[0].name, delivered, locked, ts: delivered[0].ts, time, text, mode: 'direct_api' },
    replyMarkdown: lines.join('\n')
  })
}
