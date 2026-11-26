import type { ActivityEvent } from '../../../../shared/card-activity'
import type { EngineType } from './engine-themes'

/**
 * P14: which agent answers in a card's Xomni is remembered per card; OpenClaw and Hermes turns are rebuilt from that
 * card's own log (each card keeps its own chats, per agent); Claude has no local chat endpoint, so it is offered
 * through MCP instead of being faked by another engine.
 */
const KEY = (id: string): string => `cosmic:engine:${id}`
const ENGINES: readonly EngineType[] = ['xomni', 'hermes', 'openclaw', 'claude', 'paperclip']

export function readEngine(id: string, fallback: EngineType): EngineType {
  try { const v = localStorage.getItem(KEY(id)); return v && (ENGINES as readonly string[]).includes(v) && !engineUnavailable(v as EngineType) ? (v as EngineType) : fallback } catch { return fallback }
}

export function saveEngine(id: string, engine: EngineType): void {
  try { localStorage.setItem(KEY(id), engine) } catch { /* a convenience only */ }
}

/** Why an engine cannot answer here, or null. */
export function engineUnavailable(engine: EngineType): string | null {
  if (engine === 'claude') return 'Claude Code has no local chat endpoint the app can call safely. Connect Claude Code to this card through MCP (SMART AI → MCP & access) and ask it there.'
  return null
}

export interface EngineTurn { t: number; question: string; answer: string }

/** The turns of one engine on one card, oldest first, from that card's `agent` log events (`Q: [engine] … | A: …`). */
export function engineTurns(events: readonly ActivityEvent[], engine: 'openclaw' | 'hermes'): EngineTurn[] {
  const tag = `Q: [${engine}] `
  const out: EngineTurn[] = []
  for (const e of events) {
    if (e.kind !== 'agent' || !e.detail?.startsWith(tag)) continue
    const rest = e.detail.slice(tag.length)
    const cut = rest.indexOf(' | A: ')
    if (cut === -1) continue
    out.push({ t: e.t, question: rest.slice(0, cut), answer: rest.slice(cut + ' | A: '.length) })
  }
  return out.sort((a, b) => a.t - b.t)
}
