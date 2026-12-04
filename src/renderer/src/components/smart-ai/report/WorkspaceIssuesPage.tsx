import React, { useCallback, useEffect, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'

interface IssueView {
  id: string
  date: string
  severity: 'low' | 'medium' | 'high'
  issue: string
  rootCause: string
  fixApplied?: string
  fixProposed?: string
  status: 'open' | 'fixed' | 'dismissed'
}

interface SuggestionView {
  id: string
  callerAgent: string
  at: string
  rule: string
  rationale?: string
  status: 'pending' | 'adopted' | 'rejected'
  decisionNote?: string
}

/** Xomni Workspace -> Issues & Improvements: daily evening log findings & external MCP suggestions review. */
export function WorkspaceIssuesPage(): React.JSX.Element {
  const cardId = useCurrentCard((s) => s.ctx.cardId)
  const [issues, setIssues] = useState<IssueView[]>([])
  const [suggestions, setSuggestions] = useState<SuggestionView[]>([])

  const refresh = useCallback(async () => {
    const col = window.api?.collections
    if (!col) return
    const [iRes, sRes] = await Promise.all([
      col.eveningIssuesList?.(cardId),
      col.eveningMcpSuggestionsList?.(cardId)
    ])
    if (iRes?.ok && Array.isArray(iRes.value)) setIssues(iRes.value as IssueView[])
    if (sRes?.ok && Array.isArray(sRes.value)) setSuggestions(sRes.value as SuggestionView[])
  }, [cardId])

  useEffect(() => { void refresh() }, [refresh])

  const decideSuggestion = async (suggestionId: string, adopt: boolean): Promise<void> => {
    await window.api?.collections?.eveningMcpSuggestionsReview?.({
      cardId,
      suggestionId,
      adopt,
      note: adopt ? 'Adopted via Xomni Workspace review' : 'Rejected via Xomni Workspace review'
    })
    void refresh()
  }

  return (
    <div data-testid="workspace-issues" className="u-text xs-page">
      <PageHeader icon={<span aria-hidden>🩺</span>} title="Issues & Improvements" subtitle={`Daily evening log checks, mistakes fixed, and external MCP suggestions for ${cardId}.`} />

      <section className="rc-card" style={{ marginBottom: 16 }}>
        <h3>Evening Log Issues & Fixes ({issues.length})</h3>
        {issues.length === 0 ? <p className="u-muted">No evening issues recorded for this card yet.</p> : (
          <ul className="rc-list">
            {[...issues].reverse().map((iss) => (
              <li key={iss.id} className="rc-ws">
                <span aria-hidden>{iss.status === 'fixed' ? '✅' : iss.severity === 'high' ? '🚨' : '⚠️'}</span>
                <span className="rc-main">
                  <b>[{iss.date}] {iss.issue}</b> · <small>{iss.severity.toUpperCase()} · {iss.status}</small>
                  <small className="u-muted" style={{ display: 'block' }}>Root cause: {iss.rootCause}</small>
                  {iss.fixApplied ? <small className="u-muted" style={{ display: 'block' }}>Fix applied: {iss.fixApplied}</small> : null}
                  {iss.fixProposed ? <small className="u-muted" style={{ display: 'block' }}>Fix proposed: {iss.fixProposed}</small> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rc-card">
        <h3>External MCP Suggestions (`mcp-suggestions.md`) ({suggestions.length})</h3>
        <p className="u-muted">External MCP agents cannot edit core rules directly. They append suggestions here for Xomni to evaluate.</p>
        {suggestions.length === 0 ? <p className="u-muted">No external MCP suggestions yet.</p> : (
          <ul className="rc-list">
            {[...suggestions].reverse().map((s) => (
              <li key={s.id} className="rc-ws">
                <span aria-hidden>{s.status === 'adopted' ? '✅' : s.status === 'rejected' ? '❌' : '📝'}</span>
                <span className="rc-main">
                  <b>{s.rule}</b>
                  <small className="u-muted" style={{ display: 'block' }}>By {s.callerAgent} · {s.status}{s.rationale ? ` · ${s.rationale}` : ''}</small>
                </span>
                {s.status === 'pending' ? (
                  <>
                    <button type="button" className="cx-mode on" onClick={() => void decideSuggestion(s.id, true)}>Adopt</button>
                    <button type="button" className="cx-mode" onClick={() => void decideSuggestion(s.id, false)}>Reject</button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
