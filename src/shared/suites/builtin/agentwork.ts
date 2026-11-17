import { DEFAULT_AGENTWORK_URL } from '../../contracts/agentwork'
import type { SiteSuiteManifest } from '../types'

export const agentworkSuite: SiteSuiteManifest = {
  id: 'agentwork',
  name: 'AgentWork',
  icon: '⚡',
  accent: '#a855f7',
  description: 'AgentWork portal: agents, audit runs, live run events. Controls open on its address.',
  urlPatterns: [{ host: new URL(DEFAULT_AGENTWORK_URL).hostname }],
  capabilities: ['control-panel', 'agent-control', 'commands'],
  commands: [
    { name: 'security', description: 'Run the security audit: @agentwork /security : scope' },
    { name: 'quality', description: 'Run the code quality audit: @agentwork /quality : scope' },
    { name: 'qa', description: 'Run the QA audit: @agentwork /qa : scope' },
    { name: 'two-axis', description: 'Run the two-axis review: @agentwork /two-axis : scope' },
    { name: 'gate', description: 'Run the release gate: @agentwork /gate : scope' },
    { name: 'task', description: 'Send a free task: @agentwork /task : text' },
    { name: 'status', description: 'Show the connection status: @agentwork /status' },
    { name: 'agents', description: 'List the portal agents: @agentwork /agents' }
  ],
  sessionScope: 'profile'
}
