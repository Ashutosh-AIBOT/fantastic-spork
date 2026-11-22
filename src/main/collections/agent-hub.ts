import type { AgentAnswer, AgentAskRequest, AgentInfo, AgentStep, CollectionsResult } from '../../shared/contracts/collections'

/**
 * The agents of the three levels. A card's agent answers from what its card follows (the existing card agent). A profile's agent knows all the cards of the profile: it picks the cards the
 * question is about, asks each card's agent, and writes one answer from their replies. A workspace's agent (the Observer) does the same one level up: it asks the profiles' agents.
 * Each agent that writes with the AI uses the key of its own level: the card's key first, then the global key. Without any key the replies are joined as they are.
 */
export interface HubCard { id: string; name: string; profileId?: string; companyId?: string }
export type HubChat = (messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, projectId?: string) => Promise<string | null>
export interface HubDeps {
  cards: () => Promise<HubCard[]>
  profileNames: () => Promise<Map<string, string>>
  workspaceNames: () => Promise<Map<string, string>>
  askCard: (projectId: string, message: string) => Promise<CollectionsResult<string>>
  chat?: HubChat
  /** How many websites a card follows. */
  sites?: (projectId: string) => number
  websites?: (projectId: string) => string[]
  about?: (profileId: string) => string
  keyLevel?: (projectId: string) => Promise<'tab' | 'card' | 'global' | 'none'>
  now?: () => number
}
const MAX_CARDS = 8; const MAX_PROFILES = 6; const PARALLEL = 4
const STOP = new Set('the and for with what who how are was were this that from about have has all any can you please tell give show new now today latest news and'.split(' '))
const words = (t: string): string[] => t.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w))
const fail = (e: unknown): CollectionsResult<never> => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

/** The items whose name shares words with the question first (stable), then the rest; at most `max`. */
export function pickRelevant<T>(items: readonly T[], name: (i: T) => string, message: string, max: number): T[] {
  const q = new Set(words(message)); const score = (i: T): number => words(name(i)).filter((w) => q.has(w)).length
  return items.map((i, at) => ({ i, at, s: score(i) })).sort((a, b) => b.s - a.s || a.at - b.at).slice(0, max).map((x) => x.i)
}
async function limited<T, R>(list: readonly T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(list.length); let next = 0
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (next < list.length) { const at = next++; out[at] = await fn(list[at]!) } }))
  return out
}

export function createAgentHub(deps: HubDeps) {
  const now = deps.now ?? Date.now
  /** Writes one answer from the replies of the agents below, with the key of the first agent that has one (its own level first, then the global key). */
  async function compose(who: string, question: string, steps: AgentStep[], keyOf: string[]): Promise<{ text: string; ai: boolean }> {
    const plain = steps.map((s) => `▸ ${s.name}\n${s.ok ? s.answer : `(no answer: ${s.answer})`}`).join('\n\n') || 'Nothing to ask yet: there are no cards here.'
    if (!deps.chat || steps.every((s) => !s.ok)) return { text: plain, ai: false }
    const messages = [
      { role: 'system' as const, content: `You are the agent of ${who}. Below are the replies of the agents under you, each about its own part. Answer the question using ONLY these replies, in short plain sentences. Say which part (the name after ▸) each point comes from and keep any links. If the replies do not answer it, say what they do cover. English only.` },
      { role: 'user' as const, content: `Question: ${question}\n\nReplies:\n${plain}`.slice(0, 14_000) }
    ]
    for (const id of [undefined, ...keyOf]) { try { const t = await deps.chat(messages, id); if (t && t.trim()) return { text: t.trim(), ai: true } } catch { /* the next key */ } }
    return { text: plain, ai: false }
  }
  async function cardStep(c: HubCard, message: string): Promise<AgentStep> {
    const t0 = now()
    try { const r = await deps.askCard(c.id, message); return { scope: 'card', id: c.id, name: c.name, answer: r.ok ? r.value : r.error, ok: r.ok, ms: now() - t0 } } catch (e) { return { scope: 'card', id: c.id, name: c.name, answer: e instanceof Error ? e.message : String(e), ok: false, ms: now() - t0 } }
  }
  async function profileStep(profileId: string, message: string, all: HubCard[], names: Map<string, string>): Promise<AgentStep & { ai: boolean }> {
    const t0 = now(); const cards = all.filter((c) => c.profileId === profileId); const chosen = pickRelevant(cards, (c) => c.name, message, MAX_CARDS)
    const children = await limited(chosen, PARALLEL, (c) => cardStep(c, message)); const name = names.get(profileId) ?? profileId
    const c = await compose(`the profile "${name}"`, message, children, chosen.map((x) => x.id))
    return { scope: 'profile', id: profileId, name, answer: c.text, ok: children.some((s) => s.ok), ms: now() - t0, children, ai: c.ai }
  }
  return {
    async ask(req: AgentAskRequest): Promise<CollectionsResult<AgentAnswer>> {
      try {
        const message = String(req?.message ?? '').trim(); if (!message) return fail('Ask something first.')
        const all = await deps.cards()
        if (req.scope === 'card') { const c = all.find((x) => x.id === req.id); if (!c) return fail('This card no longer exists.'); const s = await cardStep(c, message); return s.ok ? { ok: true, value: { answer: s.answer, steps: [s], ai: false } } : fail(s.answer) }
        const pn = await deps.profileNames()
        if (req.scope === 'profile') { const s = await profileStep(req.id, message, all, pn); return { ok: true, value: { answer: s.answer, steps: [s], ai: s.ai } } }
        const profiles = [...new Set(all.filter((c) => c.companyId === req.id && c.profileId).map((c) => c.profileId!))]
        const chosen = pickRelevant(profiles, (p) => pn.get(p) ?? p, message, MAX_PROFILES)
        const steps = await limited(chosen, 2, (p) => profileStep(p, message, all, pn)); const wn = (await deps.workspaceNames()).get(req.id) ?? req.id
        const c = await compose(`the workspace "${wn}" (its Observer)`, message, steps, all.filter((x) => x.companyId === req.id).slice(0, 3).map((x) => x.id))
        return { ok: true, value: { answer: c.text, steps, ai: c.ai } }
      } catch (e) { return fail(e) }
    },
    async info(req: { scope: 'card' | 'profile' | 'workspace'; id: string }): Promise<CollectionsResult<AgentInfo>> {
      try {
        const all = await deps.cards(); const pn = await deps.profileNames(); const wn = await deps.workspaceNames()
        const mine = req.scope === 'card' ? all.filter((c) => c.id === req.id) : req.scope === 'profile' ? all.filter((c) => c.profileId === req.id) : all.filter((c) => c.companyId === req.id)
        const first = mine[0]; const profiles = [...new Set(mine.map((c) => c.profileId).filter((p): p is string => Boolean(p)))]
        const cards = await Promise.all(mine.slice(0, 200).map(async (c) => ({ id: c.id, name: c.name, section: c.name.split(' · ').slice(1).join(' · ') || c.name, sites: deps.sites?.(c.id) ?? 0, websites: (deps.websites?.(c.id) ?? []).slice(0, 40), profile: pn.get(c.profileId ?? '') ?? '', key: (await deps.keyLevel?.(c.id).catch(() => 'none' as const)) ?? 'none' as const })))
        const name = req.scope === 'workspace' ? wn.get(req.id) ?? req.id : req.scope === 'profile' ? pn.get(req.id) ?? req.id : first?.name ?? req.id
        return { ok: true, value: { scope: req.scope, id: req.id, name, workspace: wn.get(first?.companyId ?? '') ?? '', about: req.scope === 'profile' ? deps.about?.(req.id) ?? '' : '', profiles: profiles.map((p) => ({ id: p, name: pn.get(p) ?? p, cards: all.filter((c) => c.profileId === p).length })), cards } }
      } catch (e) { return fail(e) }
    }
  }
}
