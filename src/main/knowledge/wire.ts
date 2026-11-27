import type { NimProvider } from '../dashboard/ai-provider'
import { getPersonBrief } from '../people'
import { ASHUTOSH_ID } from '../../voidsplan'
import { createKnowledge, registerKnowledgeIpc } from './index'

/**
 * Wires the knowledge store into the app (one call from main): IPC, the AI that writes Story / For you (the current
 * AI mode: NVIDIA pool, Hybrid or Local), and the person's goals from their Profile Home (Life Goal, 5 Stages, ways
 * to earn) for importance and "For you".
 */
export function wireKnowledge(userData: string, provider: () => Promise<NimProvider | null>): void {
  const k = createKnowledge(userData)
  k.setChat(async (messages) => { const p = await provider(); return p ? (await p.chat(messages, { maxTokens: 700, temperature: 0.2 })).content : null })
  k.setGoals(async () => (await getPersonBrief(ASHUTOSH_ID).catch(() => '')).slice(0, 4000))
  registerKnowledgeIpc(k)
}
