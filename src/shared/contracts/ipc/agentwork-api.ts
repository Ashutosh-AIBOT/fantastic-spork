import type {
  AgentWorkAgentList,
  AgentWorkCreated,
  AgentWorkCreateAgentRequest,
  AgentWorkDispatched,
  AgentWorkDispatchRequest,
  AgentWorkEventList,
  AgentWorkEventsRequest,
  AgentWorkHealth,
  AgentWorkResult,
  AgentWorkSessionStatus,
  AgentWorkTarget
} from '../agentwork'

/** window.api.agentwork: every call is scoped to a dashboard card (projectId) and returns a result union. */
export interface AgentWorkApi {
  health: (target: AgentWorkTarget) => Promise<AgentWorkResult<AgentWorkHealth>>
  listAgents: (target: AgentWorkTarget) => Promise<AgentWorkResult<AgentWorkAgentList>>
  dispatch: (req: AgentWorkDispatchRequest) => Promise<AgentWorkResult<AgentWorkDispatched>>
  sessionEvents: (req: AgentWorkEventsRequest) => Promise<AgentWorkResult<AgentWorkEventList>>
  createAgent: (req: AgentWorkCreateAgentRequest) => Promise<AgentWorkResult<AgentWorkCreated>>
  sessionStatus: (target: AgentWorkTarget) => Promise<AgentWorkResult<AgentWorkSessionStatus>>
  signIn: (target: AgentWorkTarget) => Promise<AgentWorkResult<{ opened: true }>>
}
