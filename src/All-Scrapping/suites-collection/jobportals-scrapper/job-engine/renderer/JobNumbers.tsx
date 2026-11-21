import React, { useEffect, useState } from 'react'
import type { ScraperItem, ScraperSiteRow, ScraperStats } from '../../../../../shared/contracts/ipc'

type Recent = ScraperItem & { portal: string }
const day = (iso: string | null): string => { const t = iso ? Date.parse(iso) : NaN; return Number.isNaN(t) ? '' : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }) }
const tile: React.CSSProperties = { flex: '1 1 140px', padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.04)' }

/** The job portals' numbers, kept simple: how many jobs are saved in total, how many are new today, and the most recent ones. Only job data. */
export function JobNumbers({ rows }: { rows: ScraperSiteRow[] }): React.JSX.Element | null {
  const jobs = rows.filter((r) => r.kind === 'job'); const key = jobs.map((r) => r.id).join(',')
  const [stats, setStats] = useState<Record<string, ScraperStats>>({}); const [recent, setRecent] = useState<Recent[]>([])
  useEffect(() => {
    if (!key) return undefined
    let live = true; const api = window.api.websiteScrapers; const ids = key.split(',')
    void api.cardStats(ids).then((r) => { if (live && r.ok) setStats(r.value) })
    void Promise.all(ids.map(async (id) => { const r = await api.items(id); return r.ok ? r.value.slice(0, 5).map((i): Recent => ({ ...i, portal: jobs.find((j) => j.id === id)?.name ?? id })) : [] }))
      .then((all) => { if (live) setRecent(all.flat().sort((a, b) => (b.publishedAt ?? b.fetchedAt).localeCompare(a.publishedAt ?? a.fetchedAt)).slice(0, 10)) })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, jobs.reduce((a, r) => a + r.itemCount, 0)])
  if (jobs.length === 0) return null
  const total = jobs.reduce((a, r) => a + (stats[r.id]?.total ?? r.itemCount), 0); const today = jobs.reduce((a, r) => a + (stats[r.id]?.new7d[0] ?? 0), 0)
  return (
    <div data-testid="job-numbers" style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <div style={tile}><small>Jobs saved</small><div style={{ fontSize: 24, fontWeight: 700 }} data-testid="job-total">{total}</div></div>
        <div style={tile}><small>New today</small><div style={{ fontSize: 24, fontWeight: 700 }} data-testid="job-today">{today}</div></div>
        <div style={tile}><small>Portals</small><div style={{ fontSize: 24, fontWeight: 700 }}>{jobs.length}</div></div>
      </div>
      <h4 style={{ margin: '14px 0 6px' }}>Recent jobs</h4>
      {recent.length === 0 ? <p className="slot-empty">No jobs saved yet. They appear here after a portal has been read.</p> : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {recent.map((j) => <li key={j.url} data-testid="job-recent" style={{ display: 'flex', gap: 10, justifyContent: 'space-between' }}><span><a href={j.url} target="_blank" rel="noreferrer noopener"><b>{j.title}</b></a> <small style={{ opacity: 0.6 }}>{j.company ? `${j.company} · ` : ''}{j.portal}</small></span><small style={{ opacity: 0.6 }}>{day(j.publishedAt ?? j.fetchedAt)}</small></li>)}
        </ul>)}
    </div>
  )
}
