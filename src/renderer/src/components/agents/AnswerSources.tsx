import React from 'react'
import type { AgentAnswer, AgentStep } from '../../../../shared/contracts/collections'
import { useAgentPages } from '../../lib/agent-pages'
import { FormattedAnswer } from './FormattedAnswer'
import { SidePanel } from './SidePanel'
import { shortName } from './ToolCalls'

const LEVEL = { planet: 'Planet', workspace: 'Workspace', profile: 'Profile', card: 'Card' } as const
const flat = (steps: AgentStep[], depth = 0): Array<AgentStep & { depth: number }> => steps.flatMap((s) => [{ ...s, depth }, ...flat(s.children ?? [], depth + 1)])
const domain = (u: string): string => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }
const secs = (ms: number): string => `${Math.max(0.1, Math.round(ms / 100) / 10)} s`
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

/** The right sidebar, in sections that can each be minimised: what happened to the answer you are looking at, the agents that took part and what each sent, the tool calls, the references. */
export function AnswerSources({ answer }: { answer: AgentAnswer | null }): React.JSX.Element {
  if (!answer || !answer.steps[0]) return <div className="cx-pad"><SidePanel id="sources" title="Sources"><p className="pa-empty">Ask something. The agents that answer, what each one sent and the links they gave appear here.</p></SidePanel></div>
  const rows = flat(answer.steps); const refs = referencesOf(answer.steps); const root = answer.steps[0]; const tools = rows.filter((s) => s.tool) // the tool calls themselves are in the chat, under the answer
  return (
    <div className="cx-pad" data-testid="answer-sources">
      <SidePanel id="summary" title="This answer">
        <p className="pa-sub" style={{ margin: 0 }}><span className="pa-code">{root.code ?? root.scope}</span> {root.name}<br />{secs(root.ms)} · {tools.length && rows.length === 1 ? 'counted directly, no AI used' : answer.ai ? 'written with the AI' : 'joined from the replies'}</p>
        <button type="button" className="pa-btn" style={{ marginTop: 10 }} onClick={() => useAgentPages.getState().openTrace(answer)}>Full information</button>
      </SidePanel>
      <SidePanel id="agents" title="Agents" count={rows.length}>
        <ol className="cx-agents">
          {rows.map((s) => (
            <li key={`${s.scope}-${s.id}`} data-testid="source-agent" style={{ marginLeft: Math.min(s.depth, 3) * 12 }}>
              <details>
                <summary><span className={`pa-dot ${s.ok ? 'card' : 'none'}`} /><span className="pa-code">{s.code ?? ''}</span><span className="cx-an">{shortName(s)}</span><span className="pa-lvl">{LEVEL[s.scope]}</span></summary>
                <div className="pa-meta" style={{ margin: '4px 0 6px' }}><span>{secs(s.ms)}</span>{s.score ? <span>matched {s.score}</span> : null}</div>
                <div className="cx-full"><FormattedAnswer text={s.answer} /></div>
              </details>
              <p className="cx-brief">{brief(s.answer) || (s.ok ? 'Answered from what it knows.' : 'No answer.')}</p>
            </li>))}
        </ol>
      </SidePanel>
      {refs.length ? (
        <SidePanel id="refs" title="References" count={refs.length}>
          <div className="cx-refs">{refs.slice(0, 12).map((r, i) => <a key={r.url} href={r.url} target="_blank" rel="noreferrer noopener" data-testid="reference"><span className="cx-ref-n">{i + 1}</span><span className="cx-ref-t">{r.title}</span><span className="cx-ref-s">{domain(r.url)} · {r.by}</span></a>)}</div>
        </SidePanel>) : null}
    </div>
  )
}
