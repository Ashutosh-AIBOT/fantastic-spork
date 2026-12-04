import { useCallback } from 'react'
import type { CardLevelId } from '../../../../shared/card-levels'
import { goalCardFacts, modePrompt, QUICK, systemFacts, type ChatMode } from '../../lib/chats/chat-mode'
import { convKey } from '../../lib/chats/conversations'
import { liveJobs, runLimited, settleStored } from '../../lib/chats/jobs'
import { extractPlan } from '../../lib/planner/day-plan'
import { measure } from '../../lib/metrics/xomni-metrics'
import { CHAT_SAVED, type ChatEngine } from './engine-chat'
import type { ChatMsg } from './ChatMessageThread'
import type { EngineType } from './engine-themes'

const AGENTS: readonly string[] = ['openclaw', 'hermes', 'claude', 'agy']
type Scope = { cardId: string; level: CardLevelId | 'app'; label: string; cardType?: string; workspacePath?: string } | undefined

/**
 * Goals and System messages run as background jobs: the question is posted, a "working" answer appears at once, and the
 * agent's reply replaces it when ready. The chat stays free, so several jobs and normal questions can run together.
 * The agent is the one picked in the chat (Hermes when Xomni itself is picked, as the design says).
 */
export function useModeJobs(opts: { scope: string; id: string; session: string; engine: EngineType; card: Scope; setMessages: (f: (l: ChatMsg[]) => ChatMsg[]) => void; history: () => string | undefined; format?: () => string }): (mode: Exclude<ChatMode, 'normal'>, text: string) => void {
  const { scope, id, session, engine, card, setMessages, history, format } = opts
  return useCallback((mode, text) => {
    const agent = (AGENTS.includes(engine) ? engine : 'hermes') as ChatEngine
    const jid = Date.now()
    const done = (raw: string, status: 'done' | 'error'): void => { const { text: reply, tasks } = mode === 'goals' && status === 'done' ? extractPlan(raw) : { text: raw, tasks: [] }; liveJobs.delete(jid); settleStored(convKey(scope, id), session, jid, reply, status, mode, tasks); setMessages((l) => l.map((m) => (m.id === jid ? { ...m, text: reply, job: { mode, status, ...(tasks.length ? { plan: tasks } : {}) } } : m))); window.dispatchEvent(new Event(CHAT_SAVED)) }
    setMessages((l) => [...l, { id: (l.at(-1)?.id ?? 0) + 1, mine: true, text }, { id: jid, mine: false, text: mode === 'goals' ? 'Drafting your plan…' : 'Checking the system…', ai: agent, job: { mode, status: 'working' } }])
    liveJobs.add(jid)
    void runLimited(async () => {
      try {
        const c = window.api.collections
        let facts = mode === 'goals' ? goalCardFacts() : ''
        if (mode === 'system') {
          const [jobs, morning] = await Promise.all([c.schedulesSystem?.().catch(() => null), c.laptopMorningReport?.().catch(() => null)])
          facts = systemFacts(jobs?.ok ? jobs.value : [], morning?.ok ? morning.value?.verdict?.headline : undefined)
        }
        const r = await measure({ cardId: card?.cardId ?? 'app', mode, engine: agent }, () => c.agentBridgeAskEngine({ engine: agent, message: [format?.() ?? '', modePrompt(mode, text, facts)].filter(Boolean).join('\n'), history: history(), card }), (x) => (x.ok ? x.value : ''))
        if (r.ok && mode === 'system' && text === QUICK.system[0]?.text) void c.contextSaveDigest?.({ text: r.value }).catch(() => undefined) // the morning digest becomes today's context file
        done(r.ok ? r.value : `Could not finish: ${r.error}`, r.ok ? 'done' : 'error')
      } catch (e) { done(`Could not finish: ${e instanceof Error ? e.message : String(e)}`, 'error') }
    })
  }, [scope, id, session, engine, card, setMessages, history, format])
}
