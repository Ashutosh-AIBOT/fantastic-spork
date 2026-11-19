import type { DashboardProjectChatMessage, ProjectSource } from '../../../../shared/dashboard-contract'
import { parseAgentWorkCommand, runAgentWorkCommand } from '../../../../All-Scrapping/suites-collection/full-control/agentwork/renderer'
import type { DisplayChatMessage } from './chat-message-item'
import { delegateToChild } from './delegate-to-child'
import { parseDelegation } from './parse-delegation'

export interface ParentCommandParams {
  text: string
  projectId: string
  projectName: string
  sources?: ProjectSource[]
  upsertLocal: (message: DisplayChatMessage) => void
}

/** Synchronous check, so ordinary messages never wait on anything before the normal chat path. */
export function isParentCommand(text: string): boolean {
  return parseAgentWorkCommand(text) !== null || parseDelegation(text) !== null
}

/**
 * Parent (Xomni) chat commands. `@agentwork /<command>` goes to the AgentWork portal; an explicit
 * `@slack | @teams | @whatsapp` message is delegated to that child agent. Call only when
 * `isParentCommand(text)` is true.
 */
export async function handleParentCommand(p: ParentCommandParams): Promise<void> {
  const aw = parseAgentWorkCommand(p.text)
  if (aw) {
    const persist = async (message: DashboardProjectChatMessage): Promise<void> => {
      try {
        await window.api.dashboard?.recordChatMessage?.({ projectId: p.projectId, message })
      } catch {
        /* history is best effort */
      }
    }
    await persist({ role: 'user', content: p.text, atIso: new Date().toISOString() })
    const content = await runAgentWorkCommand(aw, { projectId: p.projectId, projectName: p.projectName })
    const atIso = new Date().toISOString()
    p.upsertLocal({ id: `aw-${Date.now()}`, role: 'assistant', authorName: 'AgentWork', atIso, content })
    await persist({ role: 'assistant', content, atIso })
    return
  }
  const delegation = parseDelegation(p.text)
  if (!delegation) return
  await delegateToChild({
    text: p.text,
    delegation,
    projectId: p.projectId,
    sources: p.sources,
    upsertLocal: p.upsertLocal
  })
}
