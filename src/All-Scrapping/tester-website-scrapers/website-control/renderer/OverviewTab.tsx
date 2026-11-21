import React, { useState } from 'react'
import type { ScraperSiteDetail } from '../../../../shared/contracts/ipc'
import { HEALTH_LABEL, ago, when } from './format'

const tile: React.CSSProperties = { flex: '1 1 150px', padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.04)' }

/** The website at a glance: numbers, health, last and next read, what the reader learned, and the last seven days. */
export function OverviewTab({ d }: { d: ScraperSiteDetail }): React.JSX.Element {
  const [test, setTest] = useState<string | null>(null); const [testing, setTesting] = useState(false)
  const probe = async (): Promise<void> => {
    setTesting(true); setTest(null)
    try { const r = await window.api.websiteScrapers.probe(d.id); setTest(!r.ok ? r.error : !r.value ? 'This website is not in the list.' : `${r.value.count} items found (${r.value.rung}, ${r.value.health})${r.value.reason ? `: ${r.value.reason}` : ''}.${r.value.titles.length ? `\n${r.value.titles.map((t) => `• ${t}`).join('\n')}` : ''}\nNothing was saved.`) } catch (e) { setTest(String(e)) } finally { setTesting(false) }
  }
  const days = d.stats?.new7d ?? [0, 0, 0, 0, 0, 0, 0]; const max = Math.max(1, ...days)
  return (
    <div className="nk-tab" data-testid="wc-overview">
      <h3 className="nk-h3">📊 Overview</h3>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <div style={tile}><small>Stored</small><div style={{ fontSize: 22, fontWeight: 700 }} data-testid="wc-total">{d.stats?.total ?? d.itemCount}</div></div>
        <div style={tile}><small>New today</small><div style={{ fontSize: 22, fontWeight: 700 }} data-testid="wc-today">{days[0]}</div></div>
        <div style={tile}><small>Health</small><div style={{ fontSize: 16, fontWeight: 700 }}>{HEALTH_LABEL[d.health.health]}</div><small>{d.health.reason ?? ''}</small></div>
        <div style={tile}><small>Last read</small><div style={{ fontSize: 16, fontWeight: 700 }}>{ago(d.lastRun?.at)}</div><small>{d.lastRun ? `${d.lastRun.items} items · ${d.lastRun.newItems} new` : 'not read yet'}</small></div>
        <div style={tile}><small>Next read</small><div style={{ fontSize: 16, fontWeight: 700 }}>{d.on ? when(d.nextRunAt) : 'off'}</div><small>{d.rule.timesPerDay} a day{d.adaptive ? ' (adapts)' : ' (your rule)'}</small></div>
      </div>
      <h4 style={{ margin: '18px 0 8px' }}>New items, last 7 days</h4>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 70 }} aria-label="New items by day">
        {days.map((n, i) => <div key={i} title={`${n} new ${i === 0 ? 'today' : `${i} d ago`}`} style={{ flex: 1, height: `${Math.max(4, (n / max) * 100)}%`, background: n ? '#6366f1' : 'rgba(255,255,255,0.1)', borderRadius: 4 }} />)}
      </div>
      <h4 style={{ margin: '18px 0 6px' }}>What the reader learned</h4>
      <p className="nk-note" data-testid="wc-learned">{d.learned.feedUrl ? `Feed: ${d.learned.feedUrl}` : d.learned.noFeed ? `No feed; reads the page itself (${d.learned.rung ?? 'listing'}).` : 'Nothing yet: the first read looks for a feed, structured data and a news sitemap.'}
        {d.learned.restUntil && d.learned.restUntil > Date.now() ? ` Resting until ${new Date(d.learned.restUntil).toLocaleDateString()} (nothing new for two weeks).` : ''}</p>
      <p className="nk-note"><button type="button" disabled={testing} onClick={() => void probe()} data-testid="wc-probe">{testing ? 'Reading…' : 'Test read (saves nothing)'}</button></p>
      {test ? <pre className="nk-note" data-testid="wc-probe-result" style={{ whiteSpace: 'pre-wrap' }}>{test}</pre> : null}
      <p className="nk-note"><a href={d.url} target="_blank" rel="noreferrer noopener">{d.host}</a></p>
    </div>
  )
}
