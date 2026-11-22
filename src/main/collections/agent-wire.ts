import { IpcChannels } from '../../shared/ipc-contract'
import type { AgentAskRequest, ScrapingAskRequest } from '../../shared/contracts/collections'
import { handleInvoke } from '../ipc/handle'
import { createAgentHub, type HubChat } from './agent-hub'
import type { CollectionsIpcDeps } from './ipc'

/** The agents of cards, profiles and workspaces: one question to a profile or workspace goes down to the agents below it and the replies come back as one answer. */
export function wireAgents(deps: CollectionsIpcDeps, askCard: (req: ScrapingAskRequest) => Promise<{ ok: true; value: string } | { ok: false; error: string }>, chat?: HubChat, sites?: (projectId: string) => number): void {
  const names = async (kind: 'profiles' | 'workspaces'): Promise<Map<string, string>> => {
    try {
      if (kind === 'profiles') return new Map(((await deps.agentNames?.profiles()) ?? []).map((p) => [p.id, p.displayName]))
      return new Map(((await deps.agentNames?.workspaces()) ?? []).map((c) => [c.id, c.name]))
    } catch { return new Map() }
  }
  const hub = createAgentHub({
    cards: async () => (await deps.monitorStore.listProjects()).map((p) => ({ id: p.id, name: p.name, profileId: p.profileId, companyId: p.companyId })),
    profileNames: () => names('profiles'), workspaceNames: () => names('workspaces'),
    askCard: (projectId, message) => askCard({ projectId, message }), chat, sites, keyLevel: deps.aiKeyLevel
  })
  handleInvoke(IpcChannels.CollectionsAgentAsk, (req: unknown) => hub.ask(req as AgentAskRequest))
  handleInvoke(IpcChannels.CollectionsAgentInfo, (req: unknown) => hub.info(req as { scope: 'card' | 'profile' | 'workspace'; id: string }))
}
