import type { NimProvider } from '../dashboard/ai-provider'
import { getPersonBrief } from '../people'
import { ASHUTOSH_ID } from '../../voidsplan'
import { existsSync } from 'node:fs'
import { exportCollected, exportSummary, workRoot } from '../work-folder'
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
  const root = (): string | null => { const r = workRoot(userData); return existsSync(r) ? r : null } // exports only once you created the work folder
  registerKnowledgeIpc(k, {
    onSummary: (s, name) => { const r = root(); if (r && s.by !== null) exportSummary(r, s, name) },
    exportCollected: (node, month, items) => { const r = root(); if (!r) throw new Error('Create the work folder first (Settings → Work folder).'); return exportCollected(r, node, month, items) }
  })
}
