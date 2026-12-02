import type { DashboardChatMessage, DashboardProject, ProjectSourceChannel } from '../../shared/dashboard-contract'
import { AI_PERSONAS, type AIPersonaKey, buildAiAnsSystemPrompt, generateAiAnswer } from '../../xomni'
import type { DashboardStoredMessage } from './delta-store'

export type AutoReplyGenerate = (input: {
  project: DashboardProject
  channelId: string
  channel?: ProjectSourceChannel
  latestMsg: DashboardStoredMessage
  persona: string
  reason?: string
}) => Promise<string | null>

/** Persona fallback used when no AI provider key is configured or in offline/test runs. */
export function fallbackPersonaReply(persona: string, reason: string | undefined, sender: string): string {
  if (persona === 'friendly') {
    return reason === 'dm'
      ? `Hi ${sender}! Thanks for reaching out 😊 I received your message and I'm already looking into this for you!`
      : `Hello ${sender}! Thanks for reaching out! Noted, I am on it.`
  }
  if (persona === 'concise') return 'Received. Reviewing now.'
  if (persona === 'empathetic') {
    return `Hi ${sender}, thank you so much for reaching out! I want to reassure you that I've received your note and am prioritizing it right away. Will follow up shortly.`
  }
  if (persona === 'technical') {
    return 'Message acknowledged. Technical context and parameters recorded. Reviewing specifications and initiating follow-up.'
  }
  if (persona === 'executive') {
    return 'Status update: Message received and logged. Action items will be tracked against current milestone deliverables.'
  }
  return reason === 'dm'
    ? `Hi ${sender}! I received your message. Thanks for reaching out — I am reviewing this and will get back to you shortly.`
    : `Hello ${sender}! Thanks for mentioning me. Noted, I am looking into this right away.`
}

/** Synthesizes a natural, human-like client reply grounded in recent Slack/WhatsApp/Teams conversation history. */
export async function generateHumanAutoReply(input: {
  project: DashboardProject
  channelId: string
  channel?: ProjectSourceChannel
  history: DashboardChatMessage[]
  latestMsg: DashboardStoredMessage
  persona: string
  reason?: string
  llmGenerate?: (prompt: string, systemPrompt?: string) => Promise<string>
}): Promise<string> {
  const sender = input.latestMsg.user ? `@${input.latestMsg.user}` : 'there'
  if (!input.llmGenerate) return fallbackPersonaReply(input.persona, input.reason, sender)
  try {
    const personaDef = input.persona in AI_PERSONAS ? AI_PERSONAS[input.persona as AIPersonaKey] : AI_PERSONAS.professional
    const channelName = input.channel?.name || input.channelId
    const system = buildAiAnsSystemPrompt({
      persona: personaDef,
      channelName,
      history: input.history.map((m) => ({ user: m.userName || m.userId, text: m.text }))
    })
    const instruction = [
      `Client "${input.latestMsg.user || 'Client'}" on "${input.project.name}" just wrote: "${input.latestMsg.text || ''}".`,
      'Reply naturally like a skilled human freelancer — concise, helpful, directly addressing their message without sounding robotic.'
    ].join(' ')
    const text = (await generateAiAnswer(input.llmGenerate, instruction, system)).trim()
    return text || fallbackPersonaReply(input.persona, input.reason, sender)
  } catch {
    return fallbackPersonaReply(input.persona, input.reason, sender)
  }
}
