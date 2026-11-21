import React, { useState } from 'react'
import { useSuiteControlStore } from '../../../../renderer/src/lib/suite-control-store'
import type { ScopeApi } from '../add-power/scope-api'
import { useCardNumbers } from './use-card-numbers'

const tile: React.CSSProperties = { flex: '1 1 150px', padding: 16, borderRadius: 14, background: 'rgba(255,255,255,0.04)', minWidth: 0 }
const big: React.CSSProperties = { fontSize: 26, fontWeight: 700, lineHeight: 1.2 }
const ago = (t: number | null): string => { if (!t) return 'never'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }
const DOT: Record<string, string> = { healthy: '#4ade80', degraded: '#facc15', broken: '#f87171', blocked: '#fb923c' }

/** The numbers of a Domain Scrapper card at a glance: websites on, stored, new today, new by day, health, last read; and each website with its own numbers and a Control button. */
export function CardNumbers({ api, domain, projectName, version }: { api: ScopeApi; domain: number; projectName: string; version: unknown }): React.JSX.Element | null {
  const n = useCardNumbers(api, domain, version); const [more, setMore] = useState(false)
  if (!n) return <p className="powers-empty" role="status">Loading the numbers…</p>
  const on = n.sites.filter((s) => s.on); const max = Math.max(1, ...n.new7d)
  const rows = [...on].sort((a, b) => (n.stats[b.id]?.new7d[0] ?? 0) - (n.stats[a.id]?.new7d[0] ?? 0) || (n.stats[b.id]?.total ?? 0) - (n.stats[a.id]?.total ?? 0)).slice(0, more ? 500 : 12)
  return (
    <div data-testid="card-numbers" style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={tile}><small>Websites on</small><div style={big} data-testid="num-on">{on.length}<small style={{ fontSize: 13, opacity: 0.6 }}> of {n.sites.length}</small></div><small className="powers-hint">{n.readSites} read so far</small></div>
        <div style={tile}><small>Stored</small><div style={big} data-testid="num-total">{n.total}</div><small className="powers-hint">title, link, date, snippet</small></div>
        <div style={tile}><small>New today</small><div style={{ ...big, color: n.newToday ? '#a5b4fc' : undefined }} data-testid="num-today">{n.newToday}</div><small className="powers-hint">{n.new7d.reduce((a, b) => a + b, 0)} in 7 days</small></div>
        <div style={tile}><small>Last 7 days</small>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 44, marginTop: 6 }} aria-label="New items by day, today on the right">{[...n.new7d].reverse().map((v, i) => <div key={i} title={`${v} new`} style={{ flex: 1, height: `${Math.max(6, (v / max) * 100)}%`, background: v ? '#6366f1' : 'rgba(255,255,255,0.1)', borderRadius: 3 }} />)}</div></div>
        <div style={tile}><small>Health</small><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }} data-testid="num-health">{Object.entries(n.health).map(([h, c]) => <span key={h} title={h} style={{ fontSize: 13 }}><span style={{ color: DOT[h] }}>●</span> {c} {h}</span>)}</div><small className="powers-hint">last read {ago(n.lastReadAt)}</small></div>
      </div>
      {on.length === 0 ? <p className="powers-empty">No website of this card is on yet. Switch some on below (or the whole domain) and they are read about once a day.</p> : (
        <table style={{ width: '100%', marginTop: 14, borderCollapse: 'collapse', fontSize: 13 }} data-testid="card-numbers-table">
          <thead><tr style={{ textAlign: 'left', opacity: 0.65 }}><th>Website</th><th>Stored</th><th>New today</th><th>Last new</th><th>Health</th><th /></tr></thead>
          <tbody>{rows.map((s) => { const st = n.stats[s.id]; return (
            <tr key={s.id} data-testid={`num-row-${s.id}`} style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <td style={{ padding: '6px 4px' }}><b>{s.name}</b> <small className="powers-hint">{s.host}</small></td><td>{st?.total ?? '–'}</td><td>{st?.new7d[0] ?? '–'}</td><td>{st ? ago(st.lastNewAt) : 'not read yet'}</td>
              <td>{st ? <span style={{ color: DOT[st.health] }}>● {st.health}</span> : '–'}</td>
              <td><button type="button" className="powers-open" onClick={() => useSuiteControlStore.getState().openSuite({ suiteId: 'website-control', projectId: 'global', projectName, siteId: s.id, siteName: s.name })}>Control</button></td></tr>) })}</tbody>
        </table>)}
      {on.length > 12 ? <button type="button" className="powers-open" onClick={() => setMore((m) => !m)}>{more ? 'Show fewer' : `Show all ${on.length}`}</button> : null}
    </div>
  )
}
