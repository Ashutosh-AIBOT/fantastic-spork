import React, { useEffect } from 'react'
import type { AgentStep } from '../../../../shared/contracts/collections'
import { useAgentPages } from '../../lib/agent-pages'
import { AgentStyles } from './AgentStyles'
import { FormattedAnswer } from './FormattedAnswer'

const LEVEL = { planet: 'Planet', workspace: 'Workspace', profile: 'Profile', card: 'Card' } as const
const count = (s: AgentStep): number => 1 + (s.children ?? []).reduce((n, c) => n + count(c), 0)

function Node({ step, root }: { step: AgentStep; root?: boolean }): React.JSX.Element {
  return (
    <div data-testid="trace-node">
      <article className="pa-node">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="pa-lvl">{LEVEL[step.scope]}</span><b>{step.name}</b>
          <span className="pa-meta"><span>{step.ok ? 'answered' : 'no answer'}</span><span>{Math.max(0.1, Math.round(step.ms / 100) / 10)} s</span>{step.score ? <span>matched {step.score}</span> : null}{step.ai ? <span>written with the AI</span> : null}{step.tool ? <span data-testid="tool-used">counted by the tool {step.tool.call} · no AI used</span> : null}</span>
        </div>
        {!root && step.asked ? <div><div className="pa-label">Question it got</div><div className="pa-knows u-dyn-fg" style={{ '--dyn-fg': 'var(--pa-text)' }}>{step.asked}</div></div> : null}
        {step.knows ? <details><summary className="u-dyn-fg" style={{ cursor: 'pointer', '--dyn-fg': 'var(--pa-accent)', fontSize: 12.5 }}>What this agent knows about itself</summary><div className="pa-knows" style={{ marginTop: 6 }}>{step.knows}</div></details> : null}
        <div><div className="pa-label">{step.children?.length ? 'Its answer, written from its own knowledge and the replies below' : 'Its answer'}</div><FormattedAnswer text={step.answer} /></div>
      </article>
      {step.children?.length ? <div className="pa-kids">{step.children.map((c) => <Node key={`${c.scope}-${c.id}`} step={c} />)}</div> : null}
    </div>
  )
}

/** How an answer was made: the question, the final answer, then every agent that was asked (who, what it was asked, what it knew, what it said), from the top agent down to the cards. Shown over the page that is open. */
export function TracePage(): React.JSX.Element | null {
  const answer = useAgentPages((s) => s.trace); const close = useAgentPages((s) => s.closeTrace)
  useEffect(() => { if (!answer) return undefined; const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') { e.stopPropagation(); close() } }; window.addEventListener('keydown', esc, true); return () => window.removeEventListener('keydown', esc, true) }, [answer, close])
  if (!answer) return null
  const root = answer.steps[0]; const total = root ? count(root) : 0
  return (
    <div className="pa-trace pa-root" role="dialog" aria-modal="true" aria-label="How this answer was made" data-testid="trace-page">
      <AgentStyles />
      <div className="pa-page">
        <header className="pa-top">
          <div className="pa-grow"><div className="pa-crumb">Information</div><h2>How this answer was made</h2></div>
          <button type="button" className="pa-x" onClick={close}>Close</button>
        </header>
        <section className="pa-box"><div className="pa-label">Question</div><div style={{ fontSize: 15, fontWeight: 600 }}>{answer.question}</div>
          <div className="pa-meta" style={{ marginTop: 8 }}><span>{total} agent{total === 1 ? '' : 's'} took part</span>{root ? <span>{Math.max(0.1, Math.round(root.ms / 100) / 10)} s in all</span> : null}<span>{answer.ai ? 'Final answer written with the AI' : 'Final answer joined from the replies'}</span></div></section>
        <section className="pa-box"><div className="pa-label">Answer you got</div><FormattedAnswer text={answer.answer} /></section>
        <section aria-label="Agents asked"><h3 className="u-dyn-fg" style={{ margin: '4px 0 10px', fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', '--dyn-fg': 'var(--pa-muted)' }}>The agents asked, from the top down</h3>{root ? <Node step={root} root /> : null}</section>
      </div>
    </div>
  )
}
