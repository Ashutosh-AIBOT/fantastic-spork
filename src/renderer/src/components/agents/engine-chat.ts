import type { ActivityEvent } from '../../../../shared/card-activity'
import type { AgentAnswer } from '../../../../shared/contracts/collections'
import type { EngineType } from './engine-themes'

/**
 * P14: which agent answers in a card's Xomni is remembered per card; OpenClaw and Hermes turns are rebuilt from that
 * card's own log (each card keeps its own chats, per agent); Claude has no local chat endpoint, so it is offered
 * through MCP instead of being faked by another engine.
 */
const KEY = (id: string): string => `cosmic:engine:${id}`
const ENGINES: readonly EngineType[] = ['xomni', 'hermes', 'openclaw', 'claude', 'agy', 'paperclip']

export function readEngine(id: string, fallback: EngineType): EngineType {
  try { const v = localStorage.getItem(KEY(id)); return v && (ENGINES as readonly string[]).includes(v) && !engineUnavailable(v as EngineType) ? (v as EngineType) : fallback } catch { return fallback }
}

export function saveEngine(id: string, engine: EngineType): void {
  try { localStorage.setItem(KEY(id), engine) } catch { /* a convenience only */ }
}

/** Why an engine cannot answer here, or null. */
export function engineUnavailable(engine: EngineType): string | null {
  return engine === 'paperclip' ? 'Paperclip has no chat here: open SMART AI → Paperclip to use its page.' : null
}

export interface EngineTurn { t: number; question: string; answer: string }

/** The turns of one engine on one card, oldest first, from that card's `agent` log events (`Q: [engine] … | A: …`). */
export function engineTurns(events: readonly ActivityEvent[], engine: 'openclaw' | 'hermes' | 'claude' | 'agy'): EngineTurn[] {
  const tag = `Q: [${engine}] `
  const out: EngineTurn[] = []
  for (const e of events) {
    if (e.kind !== 'agent' || !e.detail?.startsWith(tag)) continue
    if (e.source?.method && /^(mirror-evening:|system-mode:)/.test(e.source.method)) continue
    const rest = e.detail.slice(tag.length)
    const cut = rest.indexOf(' | A: ')
    if (cut === -1) continue
    const question = rest.slice(0, cut)
    if (/^Evening log research for /i.test(question)) continue
    out.push({ t: e.t, question, answer: rest.slice(cut + ' | A: '.length) })
  }
  return out.sort((a, b) => a.t - b.t)
}

export type ChatEngine = 'openclaw' | 'hermes' | 'claude' | 'agy'
export const CHAT_ENGINES: readonly ChatEngine[] = ['openclaw', 'hermes', 'claude', 'agy']
export interface PastTurn extends EngineTurn { engine: ChatEngine }

/** Every OpenClaw / Hermes / Claude Code / AGY turn of one card, newest first, for the chat list. */
export function allEngineTurns(events: readonly ActivityEvent[]): PastTurn[] {
  return CHAT_ENGINES.flatMap((engine) => engineTurns(events, engine).map((t) => ({ ...t, engine }))).sort((a, b) => b.t - a.t)
}

/** An earlier turn of another agent, shaped as the seed of a new chat. */
export const engineSeed = (t: PastTurn): AgentAnswer => ({ question: t.question, answer: t.answer, steps: [], ai: true, engine: t.engine })

/** Tells the chat list that a turn was just saved in the card's log. */
export const CHAT_SAVED = 'cosmic:chat-saved'
