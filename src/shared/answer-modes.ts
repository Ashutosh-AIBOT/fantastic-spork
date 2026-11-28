/** The ways Xomni and every connected agent can answer: one meaning in the chat, in the agent hub and over MCP. */
export type AnswerMode = 'fast' | 'toolkit' | 'deep' | 'timeline'
export type AiMode = 'cloud' | 'hybrid' | 'local'
export type ToolHint = 'api' | 'mcp' | 'connect'

export interface ModeInfo {
  id: AnswerMode; label: string; slash: string; about: string
  /** Needs the cloud model (a plan of several steps): refused in Local AI mode. */
  needsCloud: boolean
  /** Seconds a job may run when the person gives no budget; null where there is no budget. */
  defaultBudgetSec: number | null; maxBudgetSec: number | null; expected: string
}

const MAX = 1800
/** In the order they are shown: Fast first (the default). */
export const MODES: readonly ModeInfo[] = [
  { id: 'fast', label: 'Fast', slash: '/fast', about: 'Answers from what the app already stores (RAG).', needsCloud: false, defaultBudgetSec: null, maxBudgetSec: null, expected: 'a few seconds' },
  { id: 'toolkit', label: 'Toolkit', about: 'RAG plus the toolbox: free-API finder, MCP-server finder and the connector.', slash: '/toolkit', needsCloud: false, defaultBudgetSec: 60, maxBudgetSec: 300, expected: 'up to a minute' },
  { id: 'deep', label: 'Deep', slash: '/deep', about: 'Multi-step research: stored knowledge, the toolbox and live pages, with sources.', needsCloud: true, defaultBudgetSec: 180, maxBudgetSec: MAX, expected: '3 minutes by default' },
  { id: 'timeline', label: 'Timeline', slash: '/timeline', about: 'Deep research shown as a dated timeline: date, event, source, fetch time.', needsCloud: true, defaultBudgetSec: 180, maxBudgetSec: MAX, expected: '3 minutes by default' }
]

/** `30s`, `2m`, `1h`, or a bare number of minutes; seconds, at least 1 and at most 1800; null when it is not a budget. */
export function parseBudget(text: string): number | null {
  const m = /^(\d{1,4})\s*([smh]?)$/i.exec(text.trim()); if (!m) return null
  const n = Number(m[1]); if (!n) return null
  const unit = (m[2] ?? '').toLowerCase()
  const sec = unit === 's' ? n : unit === 'h' ? n * 3600 : n * 60
  return Math.min(MAX, sec)
}

export interface SlashResult { mode?: AnswerMode; budgetSec?: number; toolHint?: ToolHint; rest: string }
const MODE_WORDS: Record<string, AnswerMode> = { fast: 'fast', toolkit: 'toolkit', deep: 'deep', timeline: 'timeline' }
const TOOL_WORDS: Record<string, ToolHint> = { api: 'api', mcp: 'mcp', connect: 'connect' }

/** A slash command at the very start of a message: `/deep 5m question`, `/budget 10m question`, `/api question`. Anything else is the question itself. */
export function parseSlash(text: string): SlashResult {
  const t = text.replace(/^\s+/, '')
  const m = /^\/([a-z]+)(?:\s+|$)([\s\S]*)$/i.exec(t)
  if (!m) return { rest: text }
  const word = m[1]!.toLowerCase(); const after = m[2] ?? ''
  const tool = TOOL_WORDS[word]; if (tool) return { mode: 'toolkit', toolHint: tool, rest: after.trim() }
  if (word === 'budget') { const [first = '', ...more] = after.split(/\s+/); const b = parseBudget(first); return b === null ? { rest: text } : { budgetSec: b, rest: more.join(' ').trim() } }
  const mode = MODE_WORDS[word]; if (!mode) return { rest: text }
  const [first = '', ...more] = after.split(/\s+/); const b = parseBudget(first)
  return b === null ? { mode, rest: after.trim() } : { mode, budgetSec: b, rest: more.join(' ').trim() }
}

/** Which modes an AI mode allows: Local runs Fast and the deterministic Toolkit only. */
export function modeAllowed(mode: AnswerMode, ai: AiMode): { ok: boolean; reason?: string } {
  const info = MODES.find((m) => m.id === mode)
  if (info?.needsCloud && ai === 'local') return { ok: false, reason: 'needs the cloud model; try Fast or Toolkit' }
  return { ok: true }
}
