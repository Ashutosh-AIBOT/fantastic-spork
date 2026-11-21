import React, { useState } from 'react'
import type { ScraperItem } from '../../../../shared/contracts/ipc'

const day = (iso: string | null): string => { const t = iso ? Date.parse(iso) : NaN; return Number.isNaN(t) ? '' : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }) }

/** What was scraped from this website, newest first, with a search. Links open the real page. */
export function ItemsTab({ items }: { items: ScraperItem[] }): React.JSX.Element {
  const [q, setQ] = useState(''); const w = q.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = items.filter((i) => w.every((x) => `${i.title} ${i.snippet}`.toLowerCase().includes(x))).slice(0, 100)
  return (
    <div className="nk-tab" data-testid="wc-items">
      <h3 className="nk-h3">📄 Scraped <small>({items.length})</small></h3>
      <input aria-label="Search scraped items" placeholder="Search titles" value={q} onChange={(e) => setQ(e.target.value)} />
      {shown.length === 0 ? <p className="nk-empty">{items.length === 0 ? 'Nothing stored yet.' : 'Nothing matches.'}</p> : (
        <ul className="powers-list">{shown.map((i) => (
          <li key={i.url} className="powers-row powers-site" data-testid="wc-item"><span className="powers-name">{i.rank ? <b style={{ opacity: 0.55, marginRight: 6 }}>#{i.rank}</b> : null}<a href={i.url} target="_blank" rel="noreferrer noopener"><b>{i.title}</b></a>{i.metric ? <small style={{ color: '#a5b4fc', marginLeft: 8 }}>{i.metric.value} {i.metric.label}</small> : null}{i.tag ? <small className="powers-hint"> · {i.tag}</small> : null}{i.snippet ? <small className="powers-reason">{i.snippet}</small> : null}</span><span className="powers-count">{day(i.publishedAt ?? i.fetchedAt)}</span></li>))}
        </ul>)}
    </div>
  )
}
