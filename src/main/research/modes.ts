import type { AgentAnswer, AgentScope, AgentStep, ModeResult, ModeRunner } from '../../shared/contracts/collections'
import { deriveWing } from '../mempalace-bridge/wings'
import type { Toolbox } from '../toolbox'
import { route, type Action, type Observation } from './actions'
import { browserReadPage } from './browser-read'
import type { createResearch, ResearchCtx } from './engine'
import { runJob, type LoopDeps, type Msg } from './loop'
import { readPage, type PageDeps } from './read-page'

export interface ModePorts {
  /** The model for planning and writing (interactive priority; the pool decides cloud, hybrid or local). */
  chat: (messages: Msg[], signal: AbortSignal) => Promise<string>
  /** Dated, cited facts under one agent (the knowledge store's hybrid search). */
  evidence: (scope: AgentScope, id: string, question: string) => Promise<string>
  toolbox: () => Toolbox | null
  page: PageDeps
  /** Research results go into the knowledge store (tag `research`). */
  save?: (o: Observation, question: string, ctx: ResearchCtx) => void
  connector?: LoopDeps['connector']
  /** One read-only question to Hermes or OpenClaw (the laptop bridge). */
  askAgent?: LoopDeps['askAgent']
  /** The web search of the owner's key (already cleaned and logged by `guarded`), or null with no key. */
  search?: () => import('./search').SearchProvider | null
  browserRead?: LoopDeps['browserRead']
  researchGate?: LoopDeps['researchGate']
  wingFor?: (ctx: ResearchCtx) => string
  now?: () => number
}
const TOOLKIT_ALLOW: Array<Action['action']> = ['search_rag', 'find_public_api', 'find_mcp_server', 'connector_call', 'ask_agent', 'finish']
const lines = (rs: Array<{ name: string; description: string; link: string; category: string }>): string => rs.map((r) => `- ${r.name} (${r.category}) — ${r.description} · ${r.link}`).join('\n') || 'Nothing matched.'

/** The loop's tools for one agent: its own stored facts, the toolbox finders (when switched on), pages, the connector. */
export function loopDepsFor(p: ModePorts, ctx: ResearchCtx): LoopDeps {
  const tb = (key: 'findApi' | 'findMcp'): Toolbox => { const t = p.toolbox(); if (!t || !t.allowed(key, ctx.id)) throw new Error('The toolbox is switched off.'); return t }
  return {
    model: p.chat, now: p.now,
    searchRag: async (q) => (await p.evidence(ctx.scope as AgentScope, ctx.id, q)) || 'Nothing stored matched.',
    findApi: async (q, category) => lines(tb('findApi').findApi({ query: q, category, limit: 8 }).results),
    findMcp: async (q) => lines(tb('findMcp').findMcp({ query: q, limit: 8 }).results),
    readPage: (url, signal) => readPage(url, p.page, signal),
    browserRead: p.browserRead ?? ((url, signal) => browserReadPage(url, { resolve: p.page.resolve, now: p.now }, signal)),
    researchGate: p.researchGate,
    wing: p.wingFor ? p.wingFor(ctx) : deriveWing({ personId: ctx.id, card: { id: ctx.id, level: 'L12', path: [] } }),
    webSearch: p.search?.() && p.toolbox()?.allowed('web', ctx.id) !== false ? async (q, signal) => (await p.search!()!.search(q, 8, signal)).map((r, i) => `${i + 1}. ${r.title} — ${r.url}\n${r.snippet}`).join('\n') || 'No results.' : undefined,
    askAgent: p.askAgent && p.toolbox()?.allowed('agents', ctx.id) ? p.askAgent : undefined,
    connector: p.connector, save: p.save ? (o, q) => p.save!(o, q, ctx) : undefined
  }
}

/** Toolkit, Deep and Timeline answers. Toolkit runs a short loop (6 steps, 60 s) or, in the Local AI mode, one deterministic lookup; Deep and Timeline queue a research job and wait for it. */
export function createModeRunner(p: ModePorts, engine: ReturnType<typeof createResearch>): ModeRunner {
  const now = p.now ?? Date.now
  const stepsOf = (steps: Array<{ action: string; ok: boolean; note: string; startedAt: number; endedAt: number }>, scope: AgentScope, id: string): AgentStep[] =>
    steps.map((s, i) => ({ scope, id, name: s.action, asked: s.action, knows: '', answer: s.note, ok: s.ok, ms: s.endedAt - s.startedAt, tool: { name: s.action, call: `step ${i + 1}` } }))
  return {
    async answer(req): Promise<ModeResult> {
      const ctx: ResearchCtx = { scope: req.scope, id: req.id }; const scope = req.scope
      if (req.mode === 'deep' || req.mode === 'timeline') {
        if (p.toolbox()?.allowed('deep', req.id) === false) return { answer: 'Deep research is switched off for this card (Toolbox in the sidebar).', ai: false }
        const job = engine.start(req.question, req.mode, Math.min(req.budgetSec ?? 180, 1800), ctx); const done = await engine.wait(job.id)
        return { answer: done.answer ?? done.partialReason ?? 'No answer.', ai: true, research: done.id, timeline: done.timeline, partial: done.state === 'partial' ? { reason: done.partialReason ?? 'The time budget ended.', at: done.endedAt ?? now() } : undefined, children: stepsOf(done.steps, scope, req.id) }
      }
      const hint = req.toolHint === 'api' ? 'find_public_api' : req.toolHint === 'mcp' ? 'find_mcp_server' : req.toolHint === 'connect' ? 'connector_call' : undefined
      if (req.aiMode === 'local') { // no model plans: one lookup chosen by the words, then the stored facts
        const kind = hint === 'find_public_api' || hint === 'find_mcp_server' ? hint : route(req.question)[0]!.action
        const d = loopDepsFor(p, ctx); let found = ''
        try { found = kind === 'find_public_api' ? await d.findApi(req.question) : kind === 'find_mcp_server' ? await d.findMcp(req.question) : await d.searchRag(req.question) } catch (e) { found = `Tool unavailable: ${e instanceof Error ? e.message : String(e)}` }
        const stored = kind === 'search_rag' ? '' : await d.searchRag(req.question).catch(() => '')
        return { answer: `Deterministic lookup (no model): ${kind.replace(/_/g, ' ')}\n${found}${stored ? `\n\nStored facts:\n${stored}` : ''}`, ai: false }
      }
      const job = { id: 'toolkit', question: req.question, mode: 'toolkit' as const, budgetSec: Math.min(req.budgetSec ?? 60, 300), state: 'running' as const, startedAt: now(), steps: [] }
      const r = await runJob(job, { ...loopDepsFor(p, ctx), allow: TOOLKIT_ALLOW, maxSteps: 6, hint }, new AbortController().signal)
      return { answer: r.answer ?? r.partialReason ?? 'No answer.', ai: true, partial: r.state === 'partial' ? { reason: r.partialReason ?? '', at: r.endedAt ?? now() } : undefined, children: stepsOf(r.steps, scope, req.id) }
    }
  }
}
export type { AgentAnswer }
