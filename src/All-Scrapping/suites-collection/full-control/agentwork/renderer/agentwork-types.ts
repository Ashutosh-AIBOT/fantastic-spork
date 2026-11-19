import type { AgentWorkAgent, AgentWorkEvent, AgentWorkSessionState } from '../../../../../shared/contracts/agentwork'
import type { RunStatus } from './run-status'

export type PortalState = 'unknown' | 'checking' | AgentWorkSessionState

export interface AgentWorkRun {
  id: string
  auditId?: string
  title: string
  status: RunStatus
  sessionId?: string
  error?: string
  startedAt: string
}

export interface ProjectSlice {
  portal: PortalState
  checkedAt?: string
  portalError?: string
  agents: AgentWorkAgent[]
  agentsLoaded: boolean
  agentsError?: string
  runs: AgentWorkRun[]
  events: Record<string, AgentWorkEvent[]>
  eventsError: Record<string, string>
}

export const emptySlice = (): ProjectSlice => ({
  portal: 'unknown',
  agents: [],
  agentsLoaded: false,
  runs: [],
  events: {},
  eventsError: {}
})
