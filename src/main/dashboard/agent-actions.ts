import { runAgentAction, type ActionRuntime, type AgentAction, type AgentActionContext as XomniContext, type AgentActionResult } from '../../xomni'
import { log } from '../logging'
import { traceHub } from '../trace'

export type { AgentAction, AgentActionResult }
export type AgentActionContext = Omit<XomniContext, keyof ActionRuntime>

const runtime: ActionRuntime = { log, trace: traceHub }

/** Run one Xomni action with the app's logger and tracer. */
export function executeAgentAction(action: AgentAction, ctx: AgentActionContext): Promise<AgentActionResult> {
  return runAgentAction(action, { ...ctx, ...runtime })
}
