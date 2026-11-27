import React, { useCallback, useEffect, useState } from 'react'
import type { ActivityPathSegment } from '../../../../shared/card-activity'
import { SUMMARY_KINDS, type KnowledgeHit, type KnowledgeNode, type KnowledgeStats, type SummaryKind, type SummaryPeriod, type SummaryView } from '../../../../shared/knowledge'

const api = (): Window['api']['collections'] => window.api.collections
const strip = (id: string): string => id.replace(/^[lL]\d+:/, '')

/** Which knowledge level a card is (plan v4 scope): L1 The Void; L2–L8 everything under the planet; L9 workspace; L10–L11 the profile; L12 its own websites. */
export function knowledgeNodeOf(ctx: { cardId: string; level: string; label?: string; path?: ReadonlyArray<Pick<ActivityPathSegment, 'level' | 'id'>> }): KnowledgeNode | null {
  const name = ctx.label
  switch (ctx.level) {
    case 'L1': return { scope: 'void', id: '', name }
    case 'L2': case 'L3': case 'L4': case 'L5': case 'L6': case 'L7': case 'L8': return { scope: 'planet', id: strip(ctx.cardId), name }
    case 'L9': return { scope: 'workspace', id: strip(ctx.cardId), name }
    case 'L10': return { scope: 'profile', id: strip(ctx.cardId), name }
    case 'L11': { const p = ctx.path?.find((s) => s.level === 'L10'); return p ? { scope: 'profile', id: strip(p.id), name } : null }
    case 'L12': return { scope: 'card', id: strip(ctx.cardId), name }
    default: return null
  }
}

const fmt = (t: number | null | undefined): string => (t ? new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—')
const box: React.CSSProperties = { background: 'rgba(15,23,42,0.72)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: 14 }
const muted = '#94a3b8'

function Cites({ s }: { s: SummaryView }): React.JSX.Element | null {
  const list = (s.cites as Array<{ n?: number; title?: string; url?: string; source?: string }>).filter((c) => typeof c === 'object' && c.url)
  if (!list.length) return null
  return <ol style={{ margin: '8px 0 0', paddingLeft: 20, fontSize: 12, color: muted }}>{list.map((c) => <li key={`${c.n}-${c.url}`} value={c.n}><a href={c.url} target="_blank" rel="noreferrer" style={{ color: '#7dd3fc' }}>{c.title}</a> · {c.source}</li>)}</ol>
}

/**
 * The Knowledge page of a card (plan v4 §R/§G): the 3 summaries of this level (Numbers · Story · For you) per day /
 * week / month, when each was built and whether newer data arrived, their history, and a search inside this card's
 * scope with both dates (when the site says it happened, when we saw it) and "also reported by".
 */
export function KnowledgePage({ ctx }: { ctx: { cardId: string; level: string; label?: string; path?: ReadonlyArray<Pick<ActivityPathSegment, 'level' | 'id'>> } }): React.JSX.Element {
  const node = knowledgeNodeOf(ctx)
  const [kind, setKind] = useState<SummaryKind>('numbers')
  const [period, setPeriod] = useState<SummaryPeriod>('day')
  const [sum, setSum] = useState<SummaryView | null>(null)
  const [hist, setHist] = useState<SummaryView[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [stats, setStats] = useState<KnowledgeStats | null>(null)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<KnowledgeHit[] | null>(null)
  const key = node ? `${node.scope}:${node.id}` : ''

  const load = useCallback(async (force = false) => {
    if (!node) return
    setBusy(true); setErr(null)
    const r = await api().knowledgeSummary({ node, kind, period, force })
    if (r.ok) setSum(r.value); else setErr(r.error)
    const h = await api().knowledgeHistory({ node, kind, limit: 10 }); if (h.ok) setHist(h.value)
    setBusy(false)
  }, [key, kind, period]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load() }, [load])
  useEffect(() => { void api().knowledgeStats().then((r) => { if (r.ok) setStats(r.value) }) }, [])

  if (!node) return <section data-testid="knowledge-page" style={{ padding: 22, color: muted }}>This card has no knowledge level.</section>
  const find = async (): Promise<void> => { const r = await api().knowledgeSearch({ node, text: q, limit: 20 }); if (r.ok) setHits(r.value); else setErr(r.error) }

  return (
    <section data-testid="knowledge-page" style={{ padding: 22, overflow: 'auto', minHeight: 0, flex: '1 1 0%', display: 'grid', gap: 14, alignContent: 'start' }}>
      <div style={{ ...box, display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: 18 }}>📚 Knowledge · {node.name ?? key}</strong>
          {stats && <span data-testid="knowledge-stats" style={{ fontSize: 12, color: muted }}>{stats.items} items · {stats.stories} stories · {stats.sources} sites · {stats.versions} versions · since {fmt(stats.firstSeenAt)}</span>}
        </div>
        <div role="tablist" aria-label="Summary kind" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {SUMMARY_KINDS.map((k) => <button key={k.id} type="button" role="tab" aria-selected={kind === k.id} data-testid={`summary-${k.id}`} title={k.hint} className={`btn ${kind === k.id ? 'primary' : 'secondary'}`} onClick={() => setKind(k.id)}>{kind === k.id ? '✓ ' : ''}{k.label}</button>)}
          <select aria-label="Period" value={period} onChange={(e) => setPeriod(e.target.value as SummaryPeriod)} style={{ marginLeft: 'auto' }}>
            <option value="day">Today</option><option value="week">This week</option><option value="month">This month</option>
          </select>
          {kind !== 'numbers' && <button type="button" className="btn ghost" disabled={busy} onClick={() => void load(true)}>{busy ? 'Writing…' : 'Summarise again'}</button>}
        </div>
        <div data-testid="summary-text" style={{ whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.5 }}>
          {busy && !sum ? 'Loading…' : sum ? sum.text : kind === 'numbers' ? 'No data yet.' : 'No summary yet — it needs an AI (Settings → AI). Numbers always work.'}
        </div>
        {sum && <span data-testid="summary-meta" style={{ fontSize: 12, color: muted }}>{sum.period} {sum.start} · built {fmt(sum.builtAt)} by {sum.by === 'ai' ? 'the AI' : 'counting'}{sum.stale ? ' · newer data has arrived' : ' · up to date'}</span>}
        {sum && <Cites s={sum} />}
        {err && <span role="alert" style={{ color: '#f85149', fontSize: 13 }}>{err}</span>}
      </div>

      {hist.length > 1 && (
        <details style={box}>
          <summary style={{ cursor: 'pointer', fontSize: 13 }}>History of this summary ({hist.length})</summary>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 12, display: 'grid', gap: 6 }}>
            {hist.map((h) => <li key={h.id}><span style={{ color: muted }}>{h.period} {h.start} · {fmt(h.builtAt)}:</span> {h.text.slice(0, 280)}</li>)}
          </ul>
        </details>
      )}

      <div style={{ ...box, display: 'grid', gap: 8 }}>
        <form onSubmit={(e) => { e.preventDefault(); void find() }} style={{ display: 'flex', gap: 6 }}>
          <input aria-label="Search this card's knowledge" placeholder="Search everything under this card…" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1 }} />
          <button type="submit" className="btn secondary">Search</button>
        </form>
        {hits && (hits.length ? (
          <ul data-testid="knowledge-hits" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
            {hits.map((h) => (
              <li key={h.id} style={{ fontSize: 13 }}>
                <a href={h.url} target="_blank" rel="noreferrer" style={{ color: '#7dd3fc', fontWeight: 600 }}>{h.title}</a>
                <div style={{ color: muted, fontSize: 12 }}>{h.source} · {h.publishedConf === 'site' ? 'published' : 'first seen'} {fmt(h.publishedAt ?? h.firstSeenAt)} · seen {fmt(h.firstSeenAt)}{h.versions > 1 ? ` · changed ${h.versions - 1}×` : ''}{h.alsoReportedBy.length ? ` · also reported by ${h.alsoReportedBy.join(', ')}` : ''} · importance {Math.round(h.importance)}</div>
                {h.snippet && <div style={{ fontSize: 12.5 }}>{h.snippet.slice(0, 220)}</div>}
                {h.why && <div style={{ color: muted, fontSize: 11 }}>why: {h.why}</div>}
                <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                  <button type="button" className="btn ghost" onClick={() => void api().knowledgeFeedback({ itemId: h.id, signal: 'useful' })}>👍 useful</button>
                  <button type="button" className="btn ghost" onClick={() => { void api().knowledgeFeedback({ itemId: h.id, signal: 'noise' }); setHits(hits.filter((x) => x.id !== h.id)) }}>🗑 noise</button>
                </div>
              </li>
            ))}
          </ul>
        ) : <span style={{ color: muted, fontSize: 13 }}>Nothing found under this card.</span>)}
      </div>
    </section>
  )
}
