import type { DashboardChatMessage } from '../../../shared/dashboard-contract'
import { AI_PERSONAS, type AIPersonaKey, generatePersonaReply } from '../../../xomni'
import { buildAiAnsSystemPrompt, generateAiAnswer } from '../../../xomni'
import type { AgentActionContext } from './types'

/** Write the AI answer for a channel: the model when there is one, the persona template when it is missing or fails. */
export async function synthesizeReply(
  ctx: AgentActionContext, persona: string, channelName: string, instruction: string, history: DashboardChatMessage[]
): Promise<string> {
  const fallback = (): string => generatePersonaReply({ personaKey: persona, channelName, instruction, history })
  if (!ctx.llmGenerate) return fallback()
  try {
    const personaDef = persona in AI_PERSONAS ? AI_PERSONAS[persona as AIPersonaKey] : AI_PERSONAS.professional
    const system = buildAiAnsSystemPrompt({ persona: personaDef, channelName, history: history.map((m) => ({ user: m.userName || m.userId, text: m.text })) })
    return await generateAiAnswer(ctx.llmGenerate, instruction, system)
  } catch {
    return fallback()
  }
}
