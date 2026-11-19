import { findAuditSuite } from '../../../../../shared/agentwork'
import type { AgentWorkCommand } from './agentwork-command'
import { useAgentWorkStore } from './agentwork-store'

type Store = Pick<typeof useAgentWorkStore, 'getState'>

const PORTAL_TEXT = {
  unknown: 'AgentWork has not been checked yet.',
  checking: 'AgentWork is still being checked.',
  ready: 'AgentWork is connected.',
  signed_out: 'AgentWork needs a sign-in. Open the AgentWork tab and press Sign in.',
  unreachable: 'AgentWork cannot be reached (offline, or the address is wrong).'
} as const

/**
 * Runs a parent-chat `@agentwork` command and returns the reply text. Every sentence comes from a
 * real result: a start is only reported when the portal returned a session id.
 */
export async function runAgentWorkCommand(
  cmd: AgentWorkCommand,
  ctx: { projectId: string; projectName: string; store?: Store }
): Promise<string> {
  const { projectId, projectName } = ctx
  const store = (ctx.store ?? useAgentWorkStore).getState()

  if (cmd.name === 'status' || cmd.name === 'agents') {
    await store.refreshStatus(projectId)
    const state = (ctx.store ?? useAgentWorkStore).getState().byProject[projectId]
    if (cmd.name === 'status') return state?.portalError ?? PORTAL_TEXT[state?.portal ?? 'unknown']
    if (state?.portal !== 'ready') return state?.portalError ?? PORTAL_TEXT[state?.portal ?? 'unknown']
    await store.loadAgents(projectId)
    const after = (ctx.store ?? useAgentWorkStore).getState().byProject[projectId]
    if (after?.agentsError) return `Could not load agents: ${after.agentsError}`
    if (!after?.agents.length) return 'AgentWork returned no agents.'
    return after.agents.map((a) => `- ${a.label} (${a.presence}): ${a.purpose}`).join('\n')
  }

  let title: string
  let query: string
  let auditId: string | undefined
  if (cmd.name === 'task') {
    if (!cmd.payload) return 'Add the task after a colon, for example `@agentwork /task : summarise open risks`.'
    title = 'Task'
    query = cmd.payload
  } else {
    const suite = findAuditSuite(cmd.name)
    if (!suite) return `Unknown AgentWork command: ${cmd.name}.`
    title = suite.name
    query = suite.buildPrompt(projectName, cmd.payload)
    auditId = suite.id
  }

  await store.startRun(projectId, { auditId, title, query })
  const run = (ctx.store ?? useAgentWorkStore).getState().byProject[projectId]?.runs[0]
  if (!run || run.status === 'failed') return `AgentWork could not start "${title}": ${run?.error ?? 'unknown error'}`
  return `Started "${title}" on AgentWork (session ${run.sessionId}). Follow it in the AgentWork tab.`
}
