import { IpcChannels } from '../../shared/ipc-contract'
import type { AgentAskRequest, AgentScope, ScrapingAskRequest } from '../../shared/contracts/collections'
import { handleInvoke } from '../ipc/handle'
import { join } from 'node:path'
import { AgentMemory } from './agent-memory'
import { createAgentHub, type HubChat } from './agent-hub'
import type { CollectionsIpcDeps } from './ipc'
import { loadBoard } from '../../All-Scrapping/shared-leader-readers'
import { BOARD_USERS } from '../../shared/system'
import { registry } from '../../All-Scrapping/tester-website-scrapers/shared-website-scraper'

let siteNames: Map<string, string> | null = null
const nameOf = (id: string): string => { siteNames ??= new Map(registry.sites.map((s) => [s.id, s.name])); return siteNames.get(id) ?? id }

/** What a system profile is about: the sentence the data file gives it (`sys-pr-cn-8004` is the profile numbered 8004 of Country News). */
function profileAbout(profileId: string): string {
  const m = /^sys-pr-([a-z]{2})-(\d+)$/.exec(profileId); const b = m && BOARD_USERS.find((u) => u.prefix === m[1]); if (!b) return ''
  for (const f of loadBoard(b.prefix).fields) { const p = f.people.find((x) => x.domain === Number(m![2])); if (p) return p.role }
  return ''
}

/** The agents of cards, profiles and workspaces: one question to a profile or workspace goes down to the agents below it and the replies come back as one answer. */
export function wireAgents(deps: CollectionsIpcDeps, askCard: (req: ScrapingAskRequest) => Promise<{ ok: true; value: string } | { ok: false; error: string }>, chat?: HubChat, extra: { sites?: (projectId: string) => number; websites?: (projectId: string) => string[] } = {}): void {
  const names = async (kind: 'profiles' | 'workspaces'): Promise<Map<string, string>> => {
    try {
      if (kind === 'profiles') return new Map(((await deps.agentNames?.profiles()) ?? []).map((p) => [p.id, p.displayName]))
      return new Map(((await deps.agentNames?.workspaces()) ?? []).map((c) => [c.id, c.name]))
    } catch { return new Map() }
  }
  const memory = new AgentMemory(join(deps.userData ?? '.', 'agents', 'agents.sqlite'))
  const hub = createAgentHub({ memory,
    cards: async () => (await ((deps.monitorStore as { listAllProjects?: () => Promise<Array<{ id: string; name: string; profileId?: string; companyId?: string }>> }).listAllProjects ?? deps.monitorStore.listProjects).call(deps.monitorStore)).map((p) => ({ id: p.id, name: p.name, profileId: p.profileId, companyId: p.companyId })),
    profileNames: () => names('profiles'), workspaceNames: () => names('workspaces'),
    askCard: (projectId, message) => askCard({ projectId, message }), chat, sites: extra.sites, websites: extra.websites ? (id) => extra.websites!(id).map(nameOf) : undefined, about: profileAbout, keyLevel: deps.aiKeyLevel
  })
  handleInvoke(IpcChannels.CollectionsAgentAsk, (req: unknown) => hub.ask(req as AgentAskRequest))
  handleInvoke(IpcChannels.CollectionsAgentInfo, (req: unknown) => hub.info(req as { scope: AgentScope; id: string }))
  handleInvoke(IpcChannels.CollectionsAgentTraces, (req: unknown) => hub.traces(req as { scope: AgentScope; id: string }))
  handleInvoke(IpcChannels.CollectionsAgentTrace, (n: unknown) => hub.trace(Number(n)))
}
