import type { CardActivityStore } from './store'

const STATUS_OUTCOME = { done: 'ok', approved: 'ok', queued: 'warn', rejected: 'warn', error: 'error' } as const
export interface AgentCall { caller: string; tool: string; tier: string; status: keyof typeof STATUS_OUTCOME; cardId: string; durationMs?: number; error?: string; argKeys?: string[] }

/** An MCP call of an agent as an activity event: who (the caller's name), which tool, the outcome, how long. Argument VALUES are never recorded; the tool and the status are. */
export function logAgentCall(c: AgentCall, store: CardActivityStore | null, t = Date.now()): void {
  try {
    store?.append([{ t, kind: 'agent', cardId: c.cardId, level: 'L11', source: { layer: 'agent', method: c.caller.replace(/^mcp:/, '').slice(0, 40) || 'agent' }, outcome: STATUS_OUTCOME[c.status] ?? 'ok', ...(c.durationMs !== undefined ? { durationMs: c.durationMs } : {}), ...(c.error ? { detail: `${c.tool} · ${c.tier} · ${c.status}: ${c.error}`.slice(0, 300) } : { detail: `${c.tool} · ${c.tier} · ${c.status}` }) }])
  } catch { /* a log line never breaks the call */ }
}

/** Something started a run: the owner or an agent pressed Read now, or a schedule fired. `name` says what (it ends up in the digest's `triggers`). */
export function logTrigger(x: { name: string; detail?: string; outcome?: 'ok' | 'warn' | 'error' }, store: CardActivityStore | null, t = Date.now()): void {
  try { store?.append([{ t, kind: 'log', cardId: 'app', level: 'app', source: { layer: 'main', method: `trigger:${x.name}`.slice(0, 60) }, outcome: x.outcome ?? 'ok', ...(x.detail ? { detail: x.detail.slice(0, 200) } : {}) }]) } catch { /* only a log line */ }
}
