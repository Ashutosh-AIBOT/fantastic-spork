import React from 'react'
import type { ScraperItem, ScraperRun } from '../../../../../shared/contracts/ipc'
import { clock } from './format'

const box: React.CSSProperties = { flex: 1, minWidth: 0, maxHeight: 260, overflowY: 'auto', background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: 12 }

/** The run log and the latest items of one site. Links only open the source page; nothing is written back. */
export function SiteDetail({ name, runs, items }: { name: string; runs: ScraperRun[]; items: ScraperItem[] }): React.JSX.Element {
  return (
    <div style={{ display: 'flex', gap: 16, marginTop: 16 }} aria-label={`${name} details`}>
      <section style={box}>
        <h5 style={{ margin: '0 0 8px' }}>Run log</h5>
        {runs.length === 0 ? <p className="slot-empty">No runs yet.</p> : runs.map((r) => (
          <div key={r.at} style={{ fontSize: 12, padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            {clock(r.at)} — <b>{r.outcome}</b>{r.rung ? ` via ${r.rung}` : ''} · {r.items} items ({r.newItems} new) · {r.durationMs} ms{r.reason ? ` · ${r.reason}` : ''}
          </div>
        ))}
      </section>
      <section style={box}>
        <h5 style={{ margin: '0 0 8px' }}>Latest items</h5>
        {items.length === 0 ? <p className="slot-empty">Nothing stored yet. Press Run now.</p> : items.slice(0, 30).map((i) => (
          <div key={i.url} style={{ fontSize: 12, padding: '4px 0' }}>
            <a href={i.url} target="_blank" rel="noreferrer noopener">{i.title}</a>
            <span style={{ opacity: 0.55 }}>{i.company ? ` · ${i.company}` : ''}{i.publishedAt ? ` · ${i.publishedAt.slice(0, 10)}` : ''}</span>
          </div>
        ))}
      </section>
    </div>
  )
}
