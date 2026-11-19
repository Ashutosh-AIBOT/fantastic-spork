export { AgentWorkPanel } from './AgentWorkPanel'
export { useAgentWorkStore, createAgentWorkStore } from './agentwork-store'
export { parseAgentWorkCommand, type AgentWorkCommand } from './agentwork-command'
export { runAgentWorkCommand } from './run-agentwork-command'

import { agentworkSlots } from './slots'
export { agentworkSlots }
export const suiteSurface = { slots: agentworkSlots }
