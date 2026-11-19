import { formatAddress } from '../../shared/a2a'
import { isPowerOn } from '../../shared/powers'
import { slack } from '../../All-Scrapping/suites-collection'
import type { ChildAgents } from '../../xomni'
import type { DashboardProject } from '../../shared/dashboard-contract'

export interface CardAgentDeps {
  agents: ChildAgents
  slackPort: slack.SlackPort
}

/**
 * Make a card's child agents match its powers: a power that is on has its agent, a power that is off does not.
 * Safe to call again after every change. Cards without a powers record (older cards) get their agents too.
 */
export function syncCardAgents(project: DashboardProject, deps: CardAgentDeps): void {
  const address = formatAddress('slack', project.id)
  const wanted = isPowerOn(project.powers, 'slack')
  const has = deps.agents.get(address) !== undefined
  if (wanted && !has) deps.agents.register(address, slack.createSlackChildAgent(deps.slackPort))
  if (!wanted && has) deps.agents.removeCard(project.id)
}
