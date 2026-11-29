import React, { useEffect, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import { Kpi } from '../stats/StatsCharts'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { personOfCard } from './ReportGoalsPage'
import type { FeedItem, FeedKind, FeedPage } from '../../../../../shared/report-feed'

const HIDDEN: Record<string, string> = { role: 'not your roles', experience: 'ask for more years than you have', seniority: 'Senior / Lead roles', remote: 'not remote', skip: 'have your skip words', place: 'in other places' }

const COPY: Record<FeedKind, { title: string; empty: string; none: string }> = {
  jobs: { title: 'Best jobs', empty: 'No job matches these filters.', none: 'No job scraper has read anything yet. Turn the job scrapers on and they appear here, combined from all sources.' },
  leads: { title: 'Leads', empty: 'No lead matches these filters.', none: 'No lead scraper has read anything yet. Turn on the Leads scrapers (freelance, bounties, hackathons, tenders, funding) and the best leads appear here.' }
}
const ago = (t: number): string => { const h = Math.round((Date.now() - t) / 3_600_000); return h < 1 ? 'just now' : h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago` }

/** Report Centre → Best jobs / Leads: everything the scrapers found, from every source and card, combined, de-duplicated and ordered best first. */
export function ReportFeedPage({ kind }: { kind: FeedKind }): React.JSX.Element {
  const c = COPY[kind]
  const [day, setDay] = useState('today'); const [text, setText] = useState(''); const [source, setSource] = useState('')
  const [remote, setRemote] = useState(false); const [sort, setSort] = useState<'best' | 'new'>('best'); const [page, setPage] = useState(1)
  const [data, setData] = useState<FeedPage | null>(null); const [error, setError] = useState<string | null>(null)
  const [pick, setPick] = useState<FeedItem[]>([])
  const personId = personOfCard(useCurrentCard((s) => s.ctx.cardId))
  useEffect(() => { setPage(1) }, [day, text, source, remote, sort])
  useEffect(() => {
    let live = true
    const t = setTimeout(() => {
      void window.api?.collections?.reportFeed?.({ kind, personId, day, text, source: source || undefined, remote: remote || undefined, sort, page }).then((r) => { if (!live) return; if (r?.ok) { setData(r.value); setError(null) } else if (r) setError(r.error) }).catch(() => undefined)
    }, text ? 250 : 0)
    return () => { live = false; clearTimeout(t) }
  }, [kind, personId, day, text, source, remote, sort, page])
  const toggle = (i: FeedItem): void => setPick((p) => (p.some((x) => x.id === i.id) ? p.filter((x) => x.id !== i.id) : [...p, i].slice(-2)))
  const tab = (id: string, label: string, n?: number): React.JSX.Element => <button key={id} type="button" className={`cx-mode${day === id ? ' on' : ''}`} aria-pressed={day === id} data-testid={`rf-day-${id}`} onClick={() => setDay(id)}>{label}{n !== undefined ? ` (${n})` : ''}</button>
  return (
    <div data-testid={`report-${kind}`} className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title={c.title} subtitle="Combined from all your cards and scrapers" />
      {error ? <p role="alert" className="u-muted">Could not read the {kind}: {error}</p> : null}
      <div className="xs-kpis">
        <Kpi label="posted today" value={String(data?.counts.today ?? 0)} /><Kpi label="posted yesterday" value={String(data?.counts.yesterday ?? 0)} /><Kpi label="all (no duplicates)" value={String(data?.counts.all ?? 0)} />
      </div>
      {data?.hidden && Object.values(data.hidden).some(Boolean) ? <p className="u-muted" data-testid="rf-hidden">Hidden by your job choices: {Object.entries(data.hidden).filter(([, n]) => n).map(([k, n]) => `${n.toLocaleString()} ${HIDDEN[k] ?? k}`).join(' · ')}. Change them in Scraper Controller → Jobs scrapers.</p> : null}
      {data && data.scored ? <p className="u-muted" data-testid="rf-basis">Best fit is scored from {data.basis}.</p> : data ? <p className="u-muted" data-testid="rf-basis">Not scored: {data.basis ?? 'no profile'}. Showing the newest first.</p> : null}
      <div className="xs-bar" role="group" aria-label="Day">{tab('today', 'Today', data?.counts.today)}{tab('yesterday', 'Yesterday', data?.counts.yesterday)}{tab('all', 'All')}
        <input type="date" aria-label="A day" data-testid="rf-date" className="rc-select" onChange={(e) => e.target.value && setDay(e.target.value)} /></div>
      <div className="xs-bar">
        <input type="search" aria-label="Search" placeholder="Search title, company, place…" data-testid="rf-text" className="rc-select rc-grow" value={text} onChange={(e) => setText(e.target.value)} />
        <select aria-label="Source" data-testid="rf-source" className="rc-select" value={source} onChange={(e) => setSource(e.target.value)}><option value="">All sources</option>{data?.sources.map((s) => <option key={s.name} value={s.name}>{s.name} ({s.n})</option>)}</select>
        <label className="rc-check"><input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} data-testid="rf-remote" /> Remote only</label>
        <select aria-label="Order" data-testid="rf-sort" className="rc-select" value={sort} onChange={(e) => setSort(e.target.value as 'best' | 'new')}><option value="best">Best fit first</option><option value="new">Newest first</option></select>
      </div>
      {pick.length === 2 ? (
        <section className="xs-sec rc-compare" aria-label="Compare" data-testid="rf-compare"><h3>Side by side</h3>
          <div className="xs-two">{pick.map((i) => <div key={i.id}><b>{i.title}</b><ul className="rc-list"><li>{i.org} · {i.location || '—'}{i.remote ? ' · remote' : ''}</li><li>Fit: {i.score ?? '–'}{i.why.length ? ` (${i.why.join('; ')})` : ''}</li><li>Pay: {i.salary ?? 'not stated'}</li><li>Posted: {i.postedAt ? ago(i.postedAt) : `first seen ${ago(i.seenAt)}`} · {i.source}</li></ul></div>)}</div>
          <button type="button" className="cx-mode" onClick={() => setPick([])}>Clear</button></section>
      ) : pick.length === 1 ? <p className="u-muted">Pick one more to compare.</p> : null}
      {data && data.counts.all === 0 ? <p className="u-muted" data-testid="rf-none">{c.none}</p> : data && data.total === 0 ? <p className="u-muted" data-testid="rf-empty">{c.empty}</p> : null}
      <ol className="rc-list" data-testid="rf-list">
        {data?.items.map((i) => (
          <li key={i.id} className="rc-job">
            <input type="checkbox" aria-label={`Compare ${i.title}`} checked={pick.some((x) => x.id === i.id)} onChange={() => toggle(i)} />
            <span className="rc-score" title={i.why.join('; ')}>{i.score ?? '–'}</span>
            <span className="rc-main"><a href={i.url} target="_blank" rel="noreferrer">{i.title}</a><small className="u-muted"> {i.org}{i.location ? ` · ${i.location}` : ''}{i.remote ? ' · remote' : ''}{i.salary ? ` · ${i.salary}` : ''}</small>{i.applied ? <b className="rc-badge"> applied</b> : null}{i.note ? <b className="rc-badge rc-note"> {i.note}</b> : null}{i.why.length ? <small className="u-muted rc-why">{i.why.join(' · ')}</small> : null}</span>
            <small className="u-muted">{i.postedAt ? ago(i.postedAt) : `seen ${ago(i.seenAt)}`} · {i.source}</small>
          </li>))}
      </ol>
      {data && data.pages > 1 ? <div className="xs-bar" role="navigation" aria-label="Pages"><button type="button" className="cx-mode" disabled={data.page <= 1} data-testid="rf-prev" onClick={() => setPage(data.page - 1)}>← Previous</button><span data-testid="rf-page">Page {data.page} of {data.pages}</span><button type="button" className="cx-mode" disabled={data.page >= data.pages} data-testid="rf-next" onClick={() => setPage(data.page + 1)}>Next →</button></div> : null}
    </div>
  )
}
