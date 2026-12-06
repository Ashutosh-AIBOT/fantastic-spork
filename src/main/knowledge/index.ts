import { personOfCardId } from '../../shared/scraper-control'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { IpcChannels } from '../../shared/ipc-contract'
import type { KnowledgeNode, KnowledgeStats, SummaryKind, SummaryPeriod, SummaryView } from '../../shared/knowledge'
import { handleInvoke } from '../ipc/handle'
import { search, tools, type Hit, type Scope, type ToolName } from './query'
import { KnowledgeStore, type InItem, type InRun } from './store'
import { Summaries, type Chat } from './summaries'
import { nearest, needingVectors, quantize, saveVectors, vectorCount } from './vectors'

/** NVIDIA embeddings (through the key pool); null when none can be made now (Local mode, no key). */
export type KnowledgeEmbedder = { model: string; embed: (texts: string[], input: 'passage' | 'query', priority?: 'interactive' | 'background') => Promise<Float32Array[]> }

export { KnowledgeStore, type InItem, type InRun, type IngestResult } from './store'
export { search, tools, ftsQuery, type Hit, type Scope, type ToolName } from './query'
export { Summaries, keepCited, periodOf, type Chat } from './summaries'
export * as gates from './gates'
export { quantize, dot, nearest, needingVectors, saveVectors } from './vectors'
export { evaluate, type Golden, type EvalReport } from './eval'
export { wireKnowledge } from './wire'
export { detectFieldDomain, scoreFieldCriteria, type FieldDomain, type FieldScoreInput, type FieldScoreResult } from './field-criteria'
export { extractPersonTags, normalizeDossierTimeline, normalizeTimelineItem, personEntityTag, slugifyPerson, type NormalizedTimelineItem, type PersonDossierInput } from './person-timeline'
export { sanitizeDataNote, ResearchGate, type ResearchGateDeps, type ResearchGateDecision } from './research-gate'

/** Minimal key-value view of the scrapers' database (their `history/`, `items/`, `runs/` documents). */
export interface KvLike { read(k: string): string | null | Promise<string | null>; list(prefix: string): string[] | Promise<string[]> }

/** How a question should be answered (mode and time budget); default is Fast. */
export interface AskOpts { mode?: import('../../shared/answer-modes').AnswerMode; budgetSec?: number }
export interface Knowledge {
  store: KnowledgeStore
  summaries: Summaries
  /** Who may read what: a level → the websites under it (null = The Void, everything). */
  setScope(resolver: (node: KnowledgeNode) => Promise<Scope>): void
  scopeOf(node: KnowledgeNode): Promise<Scope>
  /** The AI used for Story / For you (background priority), and the person's goals (Profile Home). */
  setChat(chat: Chat | null): void
  setGoals(goals: (personId?: string) => Promise<string>): void
  chat(): Chat | null
  goals(personId?: string): Promise<string>
  /** Xomni of a level (the agent hub): asks down, answers up. Set by the agents wiring. */
  setAsk(ask: (node: KnowledgeNode, question: string, opts?: AskOpts) => Promise<unknown>): void
  /** Meaning-based search (K-5): where embeddings come from (looked up per use, so the AI mode is respected). */
  setEmbedder(e: () => KnowledgeEmbedder | null): void
  /** Embeds up to `batch` items that need a vector; returns how many. Background priority. */
  indexVectors(batch?: number): Promise<number>
  /** Scoped hybrid search: keywords + (when embeddings are available) meaning, fused. Falls back to keywords alone. */
  hybrid(node: KnowledgeNode, text: string, o?: Parameters<typeof search>[3]): Promise<Hit[]>
  ask(node: KnowledgeNode, question: string, opts?: AskOpts): Promise<unknown>
  /** Dual-write from the scrapers: a read's items and its run record. */
  onRead(siteId: string, items: readonly InItem[]): void
  onRun(siteId: string, run: InRun): void
  /** One-time import of what the scrapers already stored (history by day, latest lists, runs), in small steps. */
  importFrom(kv: KvLike): Promise<{ sites: number; items: number }>
  /** Dated, cited evidence for an agent answering at a level (plan v4 §H fast path). */
  evidence(node: KnowledgeNode, question: string, limit?: number): Promise<{ text: string; hits: Hit[] }>
  stats(): KnowledgeStats
}

const nodeKey = (n: KnowledgeNode): string => (n.scope === 'void' ? 'void' : `${n.scope}:${n.id}`)
const when = (t: number): string => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'
const tick = (): Promise<void> => new Promise((r) => setImmediate(r))

let instance: Knowledge | null = null
let instanceDir = ''
/** The app's knowledge store (null before createKnowledge ran). */
export const appKnowledge = (): Knowledge | null => instance

export function createKnowledge(userData: string, now: () => number = Date.now): Knowledge {
  const dir = join(userData, 'knowledge')
  if (instance && instanceDir === dir) return instance
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const store = new KnowledgeStore(join(dir, 'catalog.db'), now)
  const summaries = new Summaries({ db: store.db, dataVersion: () => store.dataVersion(), now })
  let resolver: (node: KnowledgeNode) => Promise<Scope> = async (n) => (n.scope === 'void' || n.scope === 'planet' ? null : [])
  let chat: Chat | null = null
  let goals: (personId?: string) => Promise<string> = async () => ''
  let asker: ((node: KnowledgeNode, question: string, opts?: AskOpts) => Promise<unknown>) | null = null
  let embedder: () => KnowledgeEmbedder | null = () => null
  const qcache = new Map<string, { q: Int8Array; at: number }>() // one question asked at many levels is embedded once a minute
  const hybrid = async (node: KnowledgeNode, text: string, o: Parameters<typeof search>[3] = {}): Promise<Hit[]> => {
    const scope = await scopeOf(node)
    if (scope !== null && scope.length === 0) return []
    const e = text.trim() ? embedder() : null
    let vectorHits: Array<{ id: number; sim: number }> | undefined
    if (e && vectorCount(store.db, e.model) > 0) {
      try {
        const key = `${e.model}|${text.slice(0, 1000)}`; const hit = qcache.get(key)
        const qv = hit && now() - hit.at < 60_000 ? hit.q : quantize((await e.embed([text.slice(0, 1000)], 'query', 'interactive'))[0]!)
        if (!hit || hit.q !== qv) { qcache.set(key, { q: qv, at: now() }); if (qcache.size > 50) qcache.delete(qcache.keys().next().value!) }
        vectorHits = nearest(store.db, scope, qv, e.model, 100).filter((h) => h.sim > 0.2)
      } catch { /* keyword search alone */ }
    }
    return search(store.db, scope, text, { now: now(), ...o, vectorHits })
  }
  const scopeOf = async (n: KnowledgeNode): Promise<Scope> => (n.scope === 'void' ? null : resolver(n))
  const k: Knowledge = {
    store, summaries, scopeOf,
    setScope: (r) => { resolver = r },
    setChat: (c) => { chat = c },
    chat: () => chat,
    setAsk: (a) => { asker = a },
    setEmbedder: (e) => { embedder = e },
    hybrid,
    async indexVectors(batch = 32) {
      const e = embedder(); if (!e) return 0
      const todo = needingVectors(store.db, e.model, batch)
      if (!todo.length) return 0
      const vecs = await e.embed(todo.map((t) => t.text), 'passage', 'background')
      saveVectors(store.db, e.model, todo.map((t, i) => ({ id: t.id, v: t.v, vec: vecs[i]! })), now())
      return todo.length
    },
    ask: async (node, question, opts) => { if (!asker) throw new Error('Xomni is not ready yet.'); return asker(node, question, opts) },
    goals: (personId) => goals(personId),
    setGoals: (g) => { goals = g; void g().then((t) => { store.watchWords = new Set(t.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3)) }).catch(() => undefined) },
    // A read is copied in slices of 10 items with a pause between them, so the app never stalls on a big read.
    onRead: (siteId, items) => {
      const list = [...items]
      const step = (): void => { const part = list.splice(0, 10); if (!part.length) return; try { store.ingest(siteId, part) } catch { /* the scrapers never wait for or fail because of the knowledge copy */ } if (list.length) setImmediate(step) }
      step()
    },
    onRun: (siteId, run) => { try { store.addRun(siteId, run) } catch { /* same */ } },
    async importFrom(kv) {
      if (store.db.prepare("SELECT v FROM meta WHERE k = 'imported'").get()) return { sites: 0, items: 0 }
      let items = 0; const sites = new Set<string>()
      for (const key of await kv.list('history/')) {
        const site = /^history\/([^/]+)\//.exec(key)?.[1]; if (!site) continue
        let list: InItem[] = []
        try { list = JSON.parse((await kv.read(key)) ?? '[]') as InItem[] } catch { /* a damaged day file is skipped */ }
        for (let i = 0; i < list.length; i += 25) { try { store.ingest(site, list.slice(i, i + 25)) } catch { /* skipped */ } await tick() }
        if (list.length) { items += list.length; sites.add(site) }
      }
      for (const key of await kv.list('items/')) {
        let list: InItem[] = []
        try { list = JSON.parse((await kv.read(key)) ?? '[]') as InItem[] } catch { /* skipped */ }
        const site = list[0]?.siteId
        if (site) { for (let i = 0; i < list.length; i += 25) { try { store.ingest(site, list.slice(i, i + 25)) } catch { /* skipped */ } await tick() } items += list.length; sites.add(site) }
        await tick()
      }
      for (const key of await kv.list('runs/')) {
        const site = /^runs\/(.+)\.json$/.exec(key)?.[1]; if (!site) continue
        try { for (const r of JSON.parse((await kv.read(key)) ?? '[]') as InRun[]) store.addRun(site, r) } catch { /* skipped */ }
      }
      store.db.prepare("INSERT OR REPLACE INTO meta (k, v) VALUES ('imported', ?)").run(String(now()))
      return { sites: sites.size, items }
    },
    async evidence(node, question, limit = 10) {
      const hits = await hybrid(node, question, { limit })
      const text = hits.map((h, i) => `[K${i + 1}] ${h.title} — ${h.source} · ${h.url} · ${h.publishedConf === 'site' ? 'published' : 'first seen'} ${when(h.publishedAt ?? h.firstSeenAt)}${h.versions > 1 ? ` · changed ${h.versions - 1}×` : ''}${h.alsoReportedBy.length ? ` · also reported by ${h.alsoReportedBy.join(', ')}` : ''} · importance ${Math.round(h.importance)}\n  ${h.snippet.slice(0, 240)}`).join('\n')
      return { text, hits }
    },
    stats() {
      const one = (sql: string): number => Number((store.db.prepare(sql).get() as { n: number | null }).n ?? 0)
      const span = store.db.prepare('SELECT MIN(first_seen_at) a, MAX(last_seen_at) b FROM items').get() as { a: number | null; b: number | null }
      return { items: one('SELECT COUNT(*) n FROM items'), sources: one('SELECT COUNT(*) n FROM sources'), stories: one('SELECT COUNT(*) n FROM stories'), versions: one('SELECT COUNT(*) n FROM item_versions'), runs: one('SELECT COUNT(*) n FROM runs'), flagged: one("SELECT COUNT(*) n FROM items WHERE state = 'flag'"), archived: one('SELECT COUNT(*) n FROM archived WHERE restored_at IS NULL'), firstSeenAt: span.a, lastSeenAt: span.b, dataVersion: store.dataVersion(), imported: Boolean(store.db.prepare("SELECT v FROM meta WHERE k = 'imported'").get()) }
    }
  }
  instance = k; instanceDir = dir
  return k
}

const ok = <T,>(value: T): { ok: true; value: T } => ({ ok: true, value })
const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })
const cleanNode = (n: unknown): KnowledgeNode => {
  const x = n as Partial<KnowledgeNode>
  if (!x || !['void', 'planet', 'workspace', 'profile', 'card'].includes(String(x.scope))) throw new Error('Unknown level.')
  return { scope: x.scope as KnowledgeNode['scope'], id: String(x.id ?? ''), name: typeof x.name === 'string' ? x.name.slice(0, 200) : undefined }
}
const KINDS: SummaryKind[] = ['numbers', 'story', 'foryou']
const PERIODS: SummaryPeriod[] = ['day', 'week', 'month']

/** The knowledge IPC: search, summaries and their history, typed questions, feedback — always inside the asking level's scope. */
export interface KnowledgeIpcOptions {
  /** Called with each summary shown (the work folder's 30-summaries export). */
  onSummary?: (s: SummaryView, name: string) => void
  /** Writes a level's collected items of a month (20-collected); returns the file. */
  exportCollected?: (node: string, month: string, items: unknown[]) => string
}

export function registerKnowledgeIpc(k: Knowledge, opts: KnowledgeIpcOptions = {}): void {
  handleInvoke(IpcChannels.KnowledgeStats, async () => { try { return ok(k.stats()) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.KnowledgeSearch, async (q: { node: KnowledgeNode; text?: string; from?: number; to?: number; limit?: number }) => {
    try { const node = cleanNode(q?.node); return ok(await k.hybrid(node, String(q?.text ?? '').slice(0, 500), { from: q?.from, to: q?.to, limit: q?.limit, includeArchived: true })) } catch (e) { return fail(e) }
  })
  handleInvoke(IpcChannels.KnowledgeSummary, async (q: { node: KnowledgeNode; kind: SummaryKind; period?: SummaryPeriod; force?: boolean; at?: number }) => {
    try {
      const node = cleanNode(q?.node); const kind = KINDS.includes(q?.kind) ? q.kind : 'numbers'; const period = PERIODS.includes(q?.period as SummaryPeriod) ? (q!.period as SummaryPeriod) : 'day'
      const scope = await k.scopeOf(node); const key = nodeKey(node); const name = node.name ?? key; const at = typeof q?.at === 'number' ? q.at : undefined
      const v = kind === 'numbers' ? k.summaries.numbers(key, scope, period, at) : kind === 'story' ? await k.summaries.story(key, name, scope, period, k.chat(), [], at, q?.force === true) : await k.summaries.forYou(key, name, scope, await k.goals(personOfCardId(key.replace(/^[a-z]+:/, ''))), period, k.chat(), at, q?.force === true)
      if (v) { try { opts.onSummary?.(v, name) } catch { /* the export never blocks the page */ } }
      return ok(v)
    } catch (e) { return fail(e) }
  })
  handleInvoke(IpcChannels.KnowledgeHistory, async (q: { node: KnowledgeNode; kind: SummaryKind; limit?: number }) => { try { return ok(k.summaries.history(nodeKey(cleanNode(q?.node)), KINDS.includes(q?.kind) ? q.kind : 'numbers', q?.limit)) } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.KnowledgeTool, async (q: { node: KnowledgeNode; tool: ToolName; args?: Record<string, unknown> }) => {
    try { const t = tools[q?.tool]; if (!t) throw new Error('Unknown tool.'); return ok((t as (db: unknown, s: Scope, a: unknown) => unknown)(k.store.db, await k.scopeOf(cleanNode(q?.node)), q?.args ?? {})) } catch (e) { return fail(e) }
  })
  handleInvoke(IpcChannels.KnowledgeExport, async (q: { node: KnowledgeNode; month?: string }) => {
    try {
      if (!opts.exportCollected) throw new Error('No work folder.')
      const node = cleanNode(q?.node); const month = /^\d{4}-\d{2}$/.test(String(q?.month)) ? String(q!.month) : new Date().toISOString().slice(0, 7)
      const [y, m] = month.split('-').map(Number)
      const items = search(k.store.db, await k.scopeOf(node), '', { from: Date.UTC(y!, m! - 1, 1), to: Date.UTC(y!, m!, 1), axis: 'seen', limit: 100, perSource: 100, includeArchived: true })
      return ok(opts.exportCollected(nodeKey(node), month, items))
    } catch (e) { return fail(e) }
  })
  handleInvoke(IpcChannels.KnowledgeFeedback, async (q: { itemId: number; signal: 'useful' | 'noise' }) => { try { k.store.feedback(Number(q?.itemId), 'person', q?.signal === 'noise' ? 'noise' : 'useful'); return ok(true) } catch (e) { return fail(e) } })
}
