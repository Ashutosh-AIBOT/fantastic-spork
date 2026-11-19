import { AUDIT_SUITES } from '../../../../../shared/agentwork'

export type AgentWorkCommandName = (typeof AUDIT_SUITES)[number]['id'] | 'task' | 'status' | 'agents'

export interface AgentWorkCommand {
  name: AgentWorkCommandName
  /** Text after the first colon (audit scope or task text). */
  payload: string
}

const NAMES = [...AUDIT_SUITES.map((s) => s.id), 'task', 'status', 'agents'].join('|')
const COMMAND_RE = new RegExp(`^\\s*@agentwork\\s+/(${NAMES})\\b\\s*(?::\\s*([\\s\\S]*))?$`, 'i')

/**
 * Parent chat command, only when the message STARTS with `@agentwork /<command>`:
 *   @agentwork /security : src/main     runs an audit (security | quality | qa | two-axis | gate)
 *   @agentwork /task : do the thing     sends a free task
 *   @agentwork /status   /agents        connection status, agent list
 * Anything else (including other messages that mention "agentwork") is not a command.
 */
export function parseAgentWorkCommand(text: string): AgentWorkCommand | null {
  const m = COMMAND_RE.exec(text)
  if (!m) return null
  return { name: m[1].toLowerCase() as AgentWorkCommandName, payload: (m[2] ?? '').trim() }
}
