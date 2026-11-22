import React, { useState } from 'react'
import type { AgentAnswer, AgentStep } from '../../../../shared/contracts/collections'
import { FormattedAnswer } from './FormattedAnswer'

const secs = (ms: number): string => `${Math.max(0.1, Math.round(ms / 100) / 10)} s`
/** A card's name is "<profile> · <card>": inside a list of its profile only the card part says anything. */
export const shortName = (s: AgentStep): string => (s.scope === 'card' ? s.name.split(' · ').slice(1).join(' · ') || s.name : s.name)
const count = (s: AgentStep): number => 1 + (s.children ?? []).reduce((n, c) => n + count(c), 0)
const what = (s: AgentStep, root: boolean): string => s.tool ? `${s.tool.name}(${s.tool.call.replace(/^census\(|\)$/g, '')})` : s.children?.length ? `asked ${s.children.length} agent${s.children.length === 1 ? '' : 's'}${s.children[0]?.score ? ` · matched ${s.children[0].score}` : ''}` : root ? 'answered itself' : s.ok ? 'answered' : 'no answer'

function Row({ step, root, all }: { step: AgentStep; root: boolean; all: boolean }): React.JSX.Element {
  return (
    <li className={step.ok ? '' : 'bad'}>
      <details open={all || undefined} key={String(all)}>
        <summary><span className="cx-chev" aria-hidden>▸</span><span className="pa-code">{step.code ?? step.scope}</span><b>{shortName(step)}</b><span className="pa-t">{what(step, root)} · {secs(step.ms)}</span></summary>
        <div className="pa-call-body">
          {step.asked && !root ? <div className="pa-call-q">Asked: {step.asked}</div> : null}
          <FormattedAnswer text={step.answer} />
        </div>
      </details>
      {step.children?.length ? <ul>{step.children.map((c) => <Row key={`${c.scope}-${c.id}`} step={c} root={false} all={all} />)}</ul> : null}
    </li>
  )
}

/** What an answer did, kept in the chat like the tool calls in Claude: one quiet line ("Used 9 agents · 31.9 s", "Counted with the census tool"); open it to see every agent that was asked, and open any one of them to read what it sent. */
export function ToolCalls({ answer }: { answer: AgentAnswer }): React.JSX.Element | null {
  const [all, setAll] = useState(false)
  const root = answer.steps[0]; if (!root) return null
  const agents = count(root) - 1
  const line = root.tool && agents === 0 ? `Counted with the ${root.tool.name} tool · ${secs(root.ms)}` : agents > 0 ? `Used ${agents} agent${agents === 1 ? '' : 's'} · ${secs(root.ms)}` : `Answered from what it knows · ${secs(root.ms)}`
  return (
    <details className="pa-tools" data-testid="tool-calls">
      <summary><span className="cx-chev" aria-hidden>▸</span>{line}</summary>
      <div className="pa-tools-bar"><button type="button" className="pa-info-btn" onClick={() => setAll((v) => !v)}>{all ? 'Collapse all' : 'Expand all'}</button></div>
      <ul><Row step={root} root all={all} /></ul>
    </details>
  )
}
