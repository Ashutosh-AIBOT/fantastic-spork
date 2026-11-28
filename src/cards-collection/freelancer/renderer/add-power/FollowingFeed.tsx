import React, { useCallback, useEffect, useState } from 'react'
import type { ScrapingFeed } from '../../../../shared/contracts/collections'

const when = (iso: string): string => { const t = Date.parse(iso); return Number.isNaN(t) ? '' : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }) }

/** What is new on the websites this card follows (newest first, searchable), and a box to ask the card's agent about it. */
export function FollowingFeed({ projectId, refreshKey, show = 'both' }: { projectId: string; refreshKey: unknown; show?: 'both' | 'feed' | 'ask' }): React.JSX.Element {
  const [feed, setFeed] = useState<ScrapingFeed | null>(null)
  const [q, setQ] = useState('')
  const [onlyNew, setOnlyNew] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const load = useCallback(() => {
    window.api.collections.scrapingFeed({ projectId, q, newOnly: onlyNew, limit: 100 }).then((r) => { if (r.ok) { setFeed(r.value); setError(null) } else setError(r.error) }).catch((e) => setError(String(e)))
  }, [projectId, q, onlyNew])
  useEffect(load, [load, refreshKey])
  const send = async (): Promise<void> => {
    setAsking(true)
    try { const r = await window.api.collections.scrapingAsk({ projectId, message: question }); setAnswer(r.ok ? r.value : r.error) } finally { setAsking(false) }
  }
  return (
    <div data-testid="following-feed">
      <div className="powers-root"><span aria-hidden>📰</span><b>{feed ? `${feed.newToday} new today · ${feed.total} stored · ${feed.followed} websites followed` : 'Loading…'}</b></div>
      {show !== 'feed' ? <>
      <form className="powers-toolbar" onSubmit={(e) => { e.preventDefault(); void send() }}>
        <input aria-label="Ask about what you follow" placeholder='Ask: "what is new in physics", "which sites are failing"' value={question} onChange={(e) => setQuestion(e.target.value)} />
        <button type="submit" disabled={asking || !question.trim()}>{asking ? 'Asking…' : 'Ask'}</button>
      </form>
      {answer ? <pre className="powers-note" data-testid="agent-answer" style={{ whiteSpace: 'pre-wrap' }}>{answer}</pre> : null}
      </> : null}
      {show !== 'ask' ? <>
      <div className="powers-toolbar">
        <input aria-label="Search what is new" placeholder="Search titles and websites" value={q} onChange={(e) => setQ(e.target.value)} />
        <label><input type="checkbox" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} /> New today</label>
      </div>
      {error ? <p className="powers-error" role="alert">{error}</p> : null}
      {feed && feed.followed === 0 ? <p className="powers-empty">You follow no websites yet. Switch some on under Powers.</p> : null}
      {feed && feed.followed > 0 && feed.items.length === 0 ? <p className="powers-empty">Nothing stored yet. Websites are read about once a day (more when a site has news often) once they are switched on in Global Settings → Domain scrapers.</p> : null}
      <ul className="powers-list">
        {(feed?.items ?? []).map((i) => (
          <li key={`${i.siteId}-${i.url}`} className="powers-row powers-site" data-testid="feed-item">
            <span className="powers-icon" aria-hidden>{i.isNew ? '🆕' : '📄'}</span>
            <span className="powers-name"><a href={i.url} target="_blank" rel="noreferrer noopener"><b>{i.title}</b></a>{i.metric ? <small style={{ color: 'var(--accent-text)', marginLeft: 8 }}>{i.metric.value} {i.metric.label}</small> : null}<small className="powers-reason">{i.site}</small></span>
            <span className="powers-count">{when(i.at)}</span><span />
          </li>
        ))}
      </ul>
      </> : null}
    </div>
  )
}
