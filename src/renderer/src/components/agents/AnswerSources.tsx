import React from 'react'
import type { AgentAnswer, AgentStep } from '../../../../shared/contracts/collections'
import { useAgentPages } from '../../lib/agent-pages'
import { FormattedAnswer } from './FormattedAnswer'

const LEVEL = { planet: 'Planet', workspace: 'Workspace', profile: 'Profile', card: 'Card' } as const
const flat = (steps: AgentStep[], depth = 0): Array<AgentStep & { depth: number }> => steps.flatMap((s) => [{ ...s, depth }, ...flat(s.children ?? [], depth + 1)])
const domain = (u: string): string => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }
const brief = (t: string): string => { const s = t.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/[*_#>▸]/g, '').replace(/\s+/g, ' ').trim(); return s.length > 130 ? `${s.slice(0, 130)}…` : s }
/** The links the agents gave, once each: the title before the link, and the website. */
export function referencesOf(steps: AgentStep[]): Array<{ url: string; title: string; by: string }> {
  const seen = new Set<string>(); const out: Array<{ url: string; title: string; by: string }> = []
  for (const s of flat(steps)) for (const line of s.answer.split('\n')) {
    const url = /https?:\/\/[^\s<>)\]]+/.exec(line)?.[0]?.replace(/[.,;:!?]+$/, ''); if (!url || seen.has(url)) continue; seen.add(url)
    const title = line.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/^[\s\-•*\d.)▸]+/, '').replace(/\*\*/g, '').replace(/\s*[—–·|-]\s*$/, '').split(/\s+[—–]\s+/)[0]!.trim()
    out.push({ url, title: title || domain(url), by: s.name })
  }
  return out
}

/** The right sidebar: for the answer you are looking at, each agent that took part and what it sent (short, open one to read it all), then the references. */
export function AnswerSources({ answer }: { answer: AgentAnswer | null }): React.JSX.Element {
  if (!answer || !answer.steps[0]) return <div className="cx-pad"><h3 className="cx-h">Sources</h3><p className="pa-empty">Ask something. The agents that answer, what each one sent, and the links they gave appear here.</p></div>
  const rows = flat(answer.steps); const refs = referencesOf(answer.steps); const root = answer.steps[0]
  return (
    <div className="cx-pad" data-testid="answer-sources">
      <h3 className="cx-h">Answered by {rows.length} agent{rows.length === 1 ? '' : 's'}</h3>
      <p className="pa-sub" style={{ marginBottom: 12 }}>{Math.max(0.1, Math.round(root.ms / 100) / 10)} s · {root.tool ? 'counted directly, no AI used' : answer.ai ? 'written with the AI' : 'joined from the replies'}</p>
      <ol className="cx-agents">
        {rows.map((s) => (
          <li key={`${s.scope}-${s.id}`} data-testid="source-agent" style={{ marginLeft: Math.min(s.depth, 3) * 12 }}>
            <details>
              <summary><span className={`pa-dot ${s.ok ? 'card' : 'none'}`} /><span className="cx-an">{s.name}</span><span className="pa-lvl">{LEVEL[s.scope]}</span></summary>
              <div className="pa-meta" style={{ margin: '4px 0 6px' }}><span>{Math.max(0.1, Math.round(s.ms / 100) / 10)} s</span>{s.score ? <span>matched {s.score}</span> : null}</div>
              <div className="cx-full"><FormattedAnswer text={s.answer} /></div>
            </details>
            <p className="cx-brief">{brief(s.answer) || (s.ok ? 'Answered from what it knows.' : 'No answer.')}</p>
          </li>))}
      </ol>
      {refs.length ? <><h3 className="cx-h" style={{ marginTop: 18 }}>References ({refs.length})</h3>
        <div className="cx-refs">{refs.slice(0, 12).map((r, i) => <a key={r.url} href={r.url} target="_blank" rel="noreferrer noopener" data-testid="reference"><span className="cx-ref-n">{i + 1}</span><span className="cx-ref-t">{r.title}</span><span className="cx-ref-s">{domain(r.url)} · {r.by}</span></a>)}</div></> : null}
      <button type="button" className="pa-btn" style={{ marginTop: 16 }} onClick={() => useAgentPages.getState().openTrace(answer)}>Full information</button>
    </div>
  )
}
