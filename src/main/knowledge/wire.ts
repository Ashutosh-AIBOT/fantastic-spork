import type { NimProvider } from '../dashboard/ai-provider'
import { getPersonBrief } from '../people'
import { ASHUTOSH_ID } from '../../voidsplan'
import { existsSync } from 'node:fs'
import { exportCollected, exportSummary, workRoot } from '../work-folder'
import { appAiPool } from '../ai-pool'
import { cardActivity } from '../card-activity'
import { HardwareGuard } from '../hardware-guard'
import { createKnowledge, registerKnowledgeIpc } from './index'

/**
 * Wires the knowledge store into the app (one call from main): IPC, the AI that writes Story / For you (the current
 * AI mode: NVIDIA pool, Hybrid or Local), and the person's goals from their Profile Home (Life Goal, 5 Stages, ways
 * to earn) for importance and "For you".
 */
export function wireKnowledge(userData: string, provider: () => Promise<NimProvider | null>): void {
  const k = createKnowledge(userData)
  k.setChat(async (messages) => { const p = await provider(); return p ? (await p.chat(messages, { maxTokens: 700, temperature: 0.2 })).content : null })
  // K-5: vectors through the NVIDIA pool (none in Local mode); a few items every 2 minutes, background priority.
  k.setEmbedder(() => appAiPool()?.embedder() ?? null)
  let indexing = false
  const guard = new HardwareGuard(userData, undefined, undefined, (detail) => { cardActivity()?.append([{ t: Date.now(), kind: 'log', cardId: 'app', level: 'app', detail, source: { layer: 'main', method: 'hardware-guard' } }]) })
  const vectorTimer = setInterval(() => { if (indexing || !guard.backgroundOk()) return; indexing = true; void k.indexVectors(32).catch(() => 0).finally(() => { indexing = false }) }, 120_000)
  vectorTimer.unref()
  k.setGoals(async (personId) => (await getPersonBrief(personId || ASHUTOSH_ID).catch(() => '')).slice(0, 4000))
  const root = (): string | null => { const r = workRoot(userData); return existsSync(r) ? r : null } // exports only once you created the work folder
  registerKnowledgeIpc(k, {
    onSummary: (s, name) => { const r = root(); if (r && s.by !== null) exportSummary(r, s, name) },
    exportCollected: (node, month, items) => { const r = root(); if (!r) throw new Error('Create the work folder first (Settings → Work folder).'); return exportCollected(r, node, month, items) }
  })
}
