import React, { type RefObject } from 'react'
import type { AgentAnswer, AgentScope } from '../../../../shared/contracts/collections'
import { useAgentPages } from '../../lib/agent-pages'
import { FormattedAnswer } from './FormattedAnswer'
import { ToolCalls } from './ToolCalls'
import { ResearchProgress } from './ResearchProgress'
import { Timeline } from './Timeline'
import type { EngineTheme } from './engine-themes'
import { PlanActions } from './PlanActions'
import { KeepButton } from './KeepButton'
import type { PlanTask } from '../../lib/planner/day-plan'

export interface ChatMsg {
  id: number
  mine: boolean
  text: string
  ai?: boolean | string
  answer?: AgentAnswer
  /** Seconds the agent took (shown under the answer). */
  ms?: number
  /** A Goals or System job: working until the agent's reply replaces the text. */
  job?: { mode: 'goals' | 'system'; status: 'working' | 'done' | 'error'; plan?: PlanTask[] }
}

export function ChatMessageThread({
  messages,
  busy,
  theme,
  scope,
  agentId,
  endRef,
  onActive,
  onResearchDeeper
}: {
  messages: ChatMsg[]
  busy: boolean
  theme: EngineTheme
  scope: AgentScope
  agentId?: string
  endRef: RefObject<HTMLDivElement | null>
  onActive?: (a: AgentAnswer | null) => void
  /** Shown under a weak Fast answer; switches the answer mode to Deep. */
  onResearchDeeper?: () => void
}): React.JSX.Element {
  return (
    <div data-testid="chat-thread" className="pa-thread">
      {messages.map((m) =>
        m.mine ? (
          <div key={m.id} className="pa-row me">
            <div className="pa-bub" data-testid="msg-user">
              {m.text}
            </div>
          </div>
        ) : (
          <div key={m.id} className="pa-row agent">
            <span
              className="pa-mark u-dyn-bd"
              aria-hidden
              style={{ '--dyn-bd': `1px solid ${m.ai === 'openclaw' ? 'var(--danger)' : m.ai === 'hermes' ? 'var(--info)' : m.ai === 'claude' ? 'var(--warning)' : theme.accentColor}`, fontSize: 16 }}
            >
              {m.ai === 'openclaw' ? '🦞' : m.ai === 'hermes' ? '🪽' : m.ai === 'claude' ? '🤖' : theme.emblem}
            </span>
            <div className="pa-reply" data-testid="msg-agent" onClick={() => m.answer && onActive?.(m.answer)}>
              {m.job ? <div className={`pa-note cx-job ${m.job.status}`} data-testid="job-status">{m.job.mode === 'goals' ? '🎯 Goal' : '⚙️ System'} · {m.job.status === 'working' ? 'working…' : m.job.status === 'done' ? 'done' : 'could not finish'}</div> : null}
              {m.answer ? <ToolCalls answer={m.answer} /> : null}
              {m.answer?.partial ? <div data-testid="partial-label" className="pa-note">Partial answer: {m.answer.partial.reason}</div> : null}
              {m.answer?.timeline?.length ? <Timeline entries={m.answer.timeline} /> : <FormattedAnswer text={m.text} />}
              {m.job?.plan?.length ? <PlanActions tasks={m.job.plan} /> : null}
              <div className="pa-actions">
                {m.answer?.traceId !== undefined ? (
                  <button type="button" className="pa-info-btn" data-testid="show-information" onClick={() => useAgentPages.getState().openTrace(m.answer!)}>
                    Show information
                  </button>
                ) : null}
                {m.ms !== undefined ? <span className="pa-note" data-testid="answer-meta">{typeof m.ai === 'string' ? m.ai : 'xomni'} · {(m.ms / 1000).toFixed(1)} s</span> : null}
                {m.text.trim() && !m.job?.status?.startsWith('work') ? <KeepButton cardId={agentId ?? 'app'} msgId={m.id} text={m.text} /> : null}
                <button type="button" className="pa-info-btn" onClick={() => void navigator.clipboard?.writeText(m.text)}>
                  Copy
                </button>
                {m.answer?.weak && m.answer.mode === 'fast' && onResearchDeeper ? <button type="button" className="pa-info-btn" data-testid="research-deeper" onClick={onResearchDeeper}>Research deeper</button> : null}
                {m.ai === false && scope !== 'card' ? (
                  <span className="pa-note">Joined from the agents' replies (no AI key worked)</span>
                ) : null}
              </div>
            </div>
          </div>
        )
      )}
      {busy ? (
        <div className="pa-row agent" role="status" data-testid="agent-typing">
          <span className="pa-mark u-dyn-bd" aria-hidden style={{ '--dyn-bd': `1px solid ${theme.accentColor}` }}>
            {theme.emblem}
          </span>
          <div className="pa-reply">
            <span className="pa-dots" aria-label={`Asking ${theme.name}`}>
              <span />
              <span />
              <span />
            </span>
            {agentId ? <ResearchProgress scope={scope} id={agentId} /> : null}
          </div>
        </div>
      ) : null}
      <div ref={endRef} />
    </div>
  )
}
