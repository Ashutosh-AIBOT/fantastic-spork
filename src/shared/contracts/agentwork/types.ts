/** AgentWork portal contract: pure types, no Electron or React. Every call returns a result union; there is no fake success. */
export type AgentWorkFailureReason =
  | 'invalid_input'
  | 'unreachable'
  | 'signed_out'
  | 'timeout'
  | 'bad_response'
  | 'http_error'

export interface AgentWorkFailure {
  ok: false
  reason: AgentWorkFailureReason
  message: string
  /** HTTP status when the portal answered. */
  status?: number
}

export type AgentWorkResult<T> = ({ ok: true } & T) | AgentWorkFailure

export interface AgentWorkTarget {
  /** The dashboard card this call belongs to; selects the isolated session. */
  projectId: string
  /** Optional portal base URL; defaults to the standard portal. */
  baseUrl?: string
}

export interface AgentWorkAgent {
  id: string
  name: string
  label: string
  purpose: string
  role: string
  online: boolean
  presence: string
  deliveryMode: string
  provider?: string
}

export interface AgentWorkEvent {
  type: string
  message: string
  timestamp: string
}

export type AgentWorkHealth = { url: string; latencyMs: number }
export type AgentWorkAgentList = { agents: AgentWorkAgent[] }
export type AgentWorkDispatched = { sessionId: string; message: string }
export type AgentWorkEventList = { events: AgentWorkEvent[] }
export type AgentWorkCreated = { agentId: string }

export type AgentWorkSessionState = 'ready' | 'signed_out' | 'unreachable'
export type AgentWorkSessionStatus = { state: AgentWorkSessionState; checkedAt: string }

export interface AgentWorkDispatchRequest extends AgentWorkTarget {
  query: string
  /** Audit suite id when the query comes from the audit suite (for the run history). */
  auditId?: string
}

export interface AgentWorkEventsRequest extends AgentWorkTarget {
  sessionId: string
}

export interface AgentWorkCreateAgentRequest extends AgentWorkTarget {
  name: string
  role: string
  systemPrompt?: string
}

export const DEFAULT_AGENTWORK_URL = 'https://agents.excellencetechnologies.in'
