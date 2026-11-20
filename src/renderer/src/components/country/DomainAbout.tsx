import React, { useEffect, useState } from 'react'
import { DOMAINS } from '../../../../All-Scrapping/catalog.generated'
import type { ScrapingView } from '../../../../shared/contracts/collections'
import { domainByNumber } from '../../../../shared/knowledge-domains'

const card: React.CSSProperties = { padding: 16, borderRadius: 14, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', display: 'grid', gap: 6, alignContent: 'start' }
const Line = ({ label, value }: { label: string; value: string }): React.JSX.Element => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13 }}><span style={{ color: '#cbd5e1' }}>{label}</span><b>{value}</b></div>

/** All about one knowledge domain (or all 101 domains when none is chosen): its group, its number of sources, and how many of them the app reads. */
export function DomainAbout({ domain }: { domain: number | null }): React.JSX.Element {
  const [view, setView] = useState<ScrapingView | null>(null)
  useEffect(() => { window.api?.websiteScrapers?.scopeView?.().then((r) => { if (r.ok) setView(r.value) }).catch(() => undefined) }, [])
  const d = domainByNumber(domain); const cat = DOMAINS.find((x) => x.n === domain)
  const rows = domain === null ? DOMAINS.reduce((n, x) => n + x.sources, 0) : cat?.sources ?? 0
  const read = domain === null ? Object.values(view?.domains ?? {}).reduce((n, c) => n + c.on, 0) : view?.domains[domain]?.on
  const groups = [...new Set(DOMAINS.map((x) => x.group))]
  return (
    <section data-testid="domain-about" aria-label="About the domain" style={{ display: 'grid', gap: 14, padding: 4 }}>
      <header><h3 style={{ margin: 0 }}>{d ? `${d.n}  ${d.name}` : 'All Domains'}</h3><small style={{ color: '#94a3b8' }}>{d ? d.group : `${DOMAINS.length} knowledge domains in ${groups.length} groups`}</small></header>
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        <div style={card}>
          <h4 style={{ margin: 0 }}>📚 What it holds</h4>
          <Line label="Sources (names with links)" value={rows.toLocaleString('en')} />
          {d ? <Line label="Group" value={d.group} /> : <Line label="Groups" value={String(groups.length)} />}
          <Line label="Read by the app now" value={read === undefined ? 'checking…' : `${read.toLocaleString('en')} on`} />
        </div>
        <div style={card}>
          <h4 style={{ margin: 0 }}>🗂️ Sections of its sources</h4>
          <small style={{ color: '#94a3b8' }}>Official bodies and primary sources · News and magazines · Newsletters and podcasts · Research, journals and papers · Data, databases and tools · Create an account and take part · Learn — courses and guides · Communities and forums · YouTube and video</small>
        </div>
      </div>
      <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>Switch single sources on or off in Add Power → domains-scrapper, or in Global Settings → Domain scrapers.</p>
    </section>
  )
}
