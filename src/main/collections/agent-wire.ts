import type { DatabaseSync } from 'node:sqlite'
import { deskLayer } from '../knowledge-desk'
import { personOfCardId } from '../../shared/scraper-control'
import { resolveRolePolicy } from '../../shared/card-roles'
import { IpcChannels } from '../../shared/ipc-contract'
import type { AgentAskRequest, AgentScope, ScrapingAskRequest } from '../../shared/contracts/collections'
import type { KnowledgeNode } from '../../shared/knowledge'
import { handleInvoke } from '../ipc/handle'
import { join } from 'node:path'
import { AgentMemory } from './agent-memory'
import { createAgentHub, type HubChat } from './agent-hub'
import { appKnowledge, createKnowledge } from '../knowledge'
import { appAiPool } from '../ai-pool'
import { wireResearch } from '../research'
import type { CollectionsIpcDeps } from './ipc'
import { askAcp, laptopAnswer, XOMNI_MISSION } from '../laptop'
import type { CardControl } from '../card-control'
import { orchestrateProfileXomni } from './profile-xomni-orchestrator'
import { orchestrateProfileXomniAgency } from './profile-xomni-agency-orchestrator'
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

/** Shared world-level source IDs (`world-*`, `wl-*`, `research:public`, `world:research`) readable when `canReadWorld` is true. */
export function sharedWorldSources(db: DatabaseSync): string[] {
  try {
    const rows = db.prepare(
      "SELECT id FROM sources WHERE id LIKE 'world-%' OR id LIKE 'wl-%' OR id IN ('research:public', 'world:research')"
    ).all() as Array<{ id: string }>
    return [...new Set([...rows.map((r) => r.id), 'research:public'])]
  } catch {
    return ['research:public']
  }
}

/** Tags and persists a research observation into `KnowledgeStore` (`card:<id>` or `world:research`). */
export function saveResearchObservation(
  store: { ingest: (sourceId: string, items: Array<{ title: string; url: string; publishedAt: string | null; snippet: string; sourceId: string; siteId: string; hash: string; fetchedAt: string; tag?: string }>) => unknown },
  o: { id: string | number; kind: string; text: string; url?: string; sourceDate?: number | null; fetchedAt: number },
  q: string,
  ctx?: { scope?: string; id?: string }
): void {
  const isCard = ctx?.scope === 'card' && Boolean(ctx.id)
  const tag = isCard ? `card:${ctx.id}` : 'world:research'
  const sourceId = isCard ? `card:${ctx.id}` : 'research:public'
  const safeUrl = o.url && /^https?:\/\//i.test(o.url)
    ? o.url
    : `https://research.cosmic.local/${encodeURIComponent(o.kind)}/${encodeURIComponent(String(o.id))}`
  store.ingest(sourceId, [{
    title: (o.url ? o.text.split('\n')[0] : `${o.kind}: ${q}`).slice(0, 200),
    url: safeUrl,
    publishedAt: o.sourceDate ? new Date(o.sourceDate).toISOString() : null,
    snippet: o.text.slice(0, 600),
    sourceId,
    siteId: sourceId,
    hash: `${o.kind}:${o.url ?? q}:${o.id}`.slice(0, 200),
    fetchedAt: new Date(o.fetchedAt).toISOString(),
    tag
  }])
}

export async function resolveNodeScope(
  node: KnowledgeNode,
  opts: {
    db: DatabaseSync
    websites?: (id: string) => string[]
    listCards: () => Promise<Array<{ id: string; profileId?: string; companyId?: string; cardType?: string }>>
  }
): Promise<string[] | null> {
  if (node.scope === 'void' || node.scope === 'planet') return null
  const id = node.id.replace(/^[lL]\d+:/, '') // the cards' Xomni use ids like "l9:<workspace>"
  const world = sharedWorldSources(opts.db)
  if (node.scope === 'card') {
    const all = await opts.listCards()
    const card = all.find((c) => c.id === id)
    const policy = resolveRolePolicy({ id, level: 'L12', cardType: card?.cardType })
    const own = [...(opts.websites?.(id) ?? []), `card:${id}`]
    return [...new Set(policy.canReadWorld ? [...own, ...world] : own)]
  }
  const all = await opts.listCards()
  const mine = all.filter((c) => (node.scope === 'profile' ? c.profileId === id : c.companyId === id))
  const own = mine.flatMap((c) => [...(opts.websites?.(c.id) ?? []), `card:${c.id}`])
  return [...new Set([...own, ...world])]
}

/** The agents of cards, profiles and workspaces: one question to a profile or workspace goes down to the agents below it and the replies come back as one answer. */
export function wireAgents(deps: CollectionsIpcDeps, askCard: (req: ScrapingAskRequest) => Promise<{ ok: true; value: string } | { ok: false; error: string }>, chat?: HubChat, extra: { sites?: (projectId: string) => number; websites?: (projectId: string) => string[]; cardControl?: CardControl } = {}): void {
  const names = async (kind: 'profiles' | 'workspaces'): Promise<Map<string, string>> => {
    try {
      if (kind === 'profiles') return new Map(((await deps.agentNames?.profiles()) ?? []).map((p) => [p.id, p.displayName]))
      return new Map(((await deps.agentNames?.workspaces()) ?? []).map((c) => [c.id, c.name]))
    } catch { return new Map() }
  }
  /** The agent of a Smart AI card answers about this laptop and its agents (a live reading, then the AI key if there is one); any other card goes to its own agent. */
  const smartCard = async (projectId: string, message: string, other: () => ReturnType<typeof askCard>): ReturnType<typeof askCard> => {
    const card = (await deps.monitorStore.listProjects()).find((x) => x.id === projectId)
    if (card?.cardType !== 'smart_ai') return other()
    const live = await laptopAnswer(message); if (live) return { ok: true, value: live.text }
    if (extra.cardControl) {
      try { const agency = await orchestrateProfileXomniAgency({ control: extra.cardControl, message, chat }); if (agency) return { ok: true, value: agency } } catch (e) { return { ok: true, value: e instanceof Error ? e.message : String(e) } }
      try { const orch = await orchestrateProfileXomni({ control: extra.cardControl, projectId, message, chat }); if (orch) return { ok: true, value: orch } } catch (e) { return { ok: true, value: e instanceof Error ? e.message : String(e) } }
    }
    if (chat) { try { const t = await chat([{ role: 'system', content: `${XOMNI_MISSION}\nYou are Xomni, the agent of the Smart AI card "${card.name}". You know this laptop, the agents on it (Hermes, Paperclip, OpenClaw), and you can create/edit/schedule project cards or delegate to child card agents over A2A. Answer briefly and never invent.` }, { role: 'user', content: `${deskLayer(personOfCardId(projectId), message)}${deskLayer(personOfCardId(projectId), message) ? '\n\n' : ''}${message}` }], projectId); if (t?.trim()) return { ok: true, value: t.trim() } } catch { /* the plain answer below */ } }
    return { ok: true, value: 'Ask me about this laptop, your 32 card types, creating/editing a card, or delegating a task to any project card agent.' }
  }
  const memory = new AgentMemory(join(deps.userData ?? '.', 'agents', 'agents.sqlite'))
  const k = deps.userData ? createKnowledge(deps.userData) : null
  const ownerWords = new Set<string>(); void names('profiles').then((m) => { for (const n of m.values()) { ownerWords.add(n); for (const w of n.split(/\s+/)) if (w.length > 2) ownerWords.add(w) } })
  const evidenceOf = async (scope: AgentScope, id: string, q: string): Promise<string> => (await appKnowledge()?.evidence({ scope, id }, q, 10))?.text ?? ''
  const modes = k && deps.aiProvider ? wireResearch({
    db: k.store.db, evidence: evidenceOf, askAgent: async (_agent, q) => { const r = await askAcp(`Answer this question in plain text only. Do not run commands, edit files or use tools.\n${q}`, { timeoutMs: 90_000 }); return r.text || 'Hermes gave no answer.' }, privateWords: () => [...ownerWords],
    chat: async (m, maxTokens) => { const p = await deps.aiProvider!(); return p ? (await p.chat(m, { maxTokens, temperature: 0.2 })).content : null },
    // Tag research with `card:<id>` for card-scoped runs or `world:research` for world/planet runs.
    save: (o, q, ctx) => {
      try { saveResearchObservation(k.store, o, q, ctx) } catch { /* not saved */ }
    }
  }) : undefined
  const hub = createAgentHub({ memory, modes, aiMode: () => appAiPool()?.mode() ?? 'cloud',
    cards: async () => (await ((deps.monitorStore as { listAllProjects?: () => Promise<Array<{ id: string; name: string; profileId?: string; companyId?: string }>> }).listAllProjects ?? deps.monitorStore.listProjects).call(deps.monitorStore)).map((p) => ({ id: p.id, name: p.name, profileId: p.profileId, companyId: p.companyId })),
    profileNames: () => names('profiles'), workspaceNames: () => names('workspaces'),
    askCard: (projectId, message) => smartCard(projectId, message, () => askCard({ projectId, message })), chat, sites: extra.sites, websites: extra.websites ? (id) => extra.websites!(id).map(nameOf) : undefined, about: profileAbout, keyLevel: deps.aiKeyLevel,
    evidence: evidenceOf
  })
  // Plan v4 scope: a level reads only the websites of the cards under it (a card its own; The Void / the planet everything).
  if (deps.userData) createKnowledge(deps.userData).setAsk(async (node, question, opts) => {
    const r = await hub.ask({ scope: node.scope === 'void' ? 'planet' : node.scope, id: node.scope === 'void' ? 'earth' : node.id, message: question, mode: opts?.mode, budgetSec: opts?.budgetSec } as AgentAskRequest)
    if (!r.ok) throw new Error(r.error)
    return { answer: r.value.answer, ai: r.value.ai, traceId: r.value.traceId, asked: (r.value.steps ?? []).map((s) => ({ scope: s.scope, name: s.name, ok: s.ok })) }
  })
  if (deps.userData) createKnowledge(deps.userData).setScope(async (node) =>
    resolveNodeScope(node, {
      db: createKnowledge(deps.userData!).store.db,
      websites: extra.websites,
      listCards: () => ((deps.monitorStore as { listAllProjects?: () => Promise<Array<{ id: string; profileId?: string; companyId?: string; cardType?: string }>> }).listAllProjects ?? deps.monitorStore.listProjects).call(deps.monitorStore)
    })
  )
  handleInvoke(IpcChannels.CollectionsAgentAsk, (req: unknown) => hub.ask(req as AgentAskRequest))
  handleInvoke(IpcChannels.CollectionsAgentInfo, (req: unknown) => hub.info(req as { scope: AgentScope; id: string }))
  handleInvoke(IpcChannels.CollectionsAgentTraces, (req: unknown) => hub.traces(req as { scope: AgentScope; id: string }))
  handleInvoke(IpcChannels.CollectionsAgentTrace, (n: unknown) => hub.trace(Number(n)))
}
