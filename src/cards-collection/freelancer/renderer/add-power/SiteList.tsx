import React, { useMemo, useState } from 'react'
import { tri } from '../../../../shared/scraping'
import type { ScrapingSite, ScrapingView } from '../../../../shared/contracts/collections'
import { useSuiteControlStore } from '../../../../renderer/src/lib/suite-control-store'
import { LinkList } from './LinkList'
import { SiteRowPills } from './SiteRowPills'
import { TriSwitch } from './TriSwitch'
import type { ScopeApi } from './scope-api'
import { useSites } from './use-scraping'

type Show = 'all' | 'on' | 'off'
const ATTENTION = new Set(['retrying', 'needs-session', 'replaced', 'removed'])

function Row({ api, site, busy, extra, onToggle }: { api: ScopeApi; site: ScrapingSite; busy: boolean; extra?: (s: ScrapingSite) => React.ReactNode; onToggle: (on: boolean) => void }): React.JSX.Element {
  const [open, setOpen] = useState(false)
  return (
    <li className="powers-row powers-site" data-testid={`site-${site.id}`}>
      <span className="powers-icon" aria-hidden>🌐</span>
      <span className="powers-name"><b>{site.name}</b><small className="powers-reason">{site.india ? '🇮🇳 ' : ''}{site.host}{site.section ? <> · {site.section.replace(/^[^\p{L}\p{N}]+/u, '')}</> : null}{site.key?.startsWith('r:') && site.url ? <> · <a href={site.url} target="_blank" rel="noreferrer">{site.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)}</a></> : site.links ? <> · <button type="button" className="powers-open" aria-expanded={open} onClick={() => setOpen(!open)}>{site.links} link{site.links === 1 ? '' : 's'}</button></> : null}</small>{open ? <LinkList api={api} siteId={site.id} /> : null}{extra?.(site)}</span>
      <SiteRowPills site={site} />
      <button type="button" className="powers-open" data-testid={`control-${site.id}`} title="Schedule, power, logs and what was scraped for this website" onClick={() => useSuiteControlStore.getState().openSuite({ suiteId: 'website-control', projectId: 'global', projectName: site.name, siteId: site.id, siteName: site.name })}>Control</button>
      <TriSwitch state={site.on ? 'all' : 'none'} label={`${site.name} follow`} disabled={busy || site.status === 'blocked' || site.status === 'tool'} onChange={onToggle} />
    </li>
  )
}

/** Every website of one domain, each with its own switch; the switch on top does all of them. Search and an on/off filter for the long lists. */
export function SiteList({ api, domain, view, busy, extra, refreshKey, onToggle }: { api: ScopeApi; domain: number; view: ScrapingView | null; busy: boolean; extra?: (s: ScrapingSite) => React.ReactNode; refreshKey?: number; onToggle: (key: string, on: boolean) => void }): React.JSX.Element {
  const { sites, error } = useSites(api, domain, `${refreshKey ?? 0}${JSON.stringify(view?.overrides)}`)
  const [q, setQ] = useState(''); const [show, setShow] = useState<Show>('all'); const [section, setSection] = useState(''); const [attentionOnly, setAttentionOnly] = useState(false)
  const sections = useMemo(() => [...new Set((sites ?? []).map((s) => s.section).filter((x): x is string => Boolean(x)))], [sites])
  const count = view?.domains[domain]
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    return (sites ?? []).filter((s) => (show === 'all' || (show === 'on') === s.on) && (!attentionOnly || (s.ladder ? ATTENTION.has(s.ladder.kind) : false)) && (!section || s.section === section) && words.every((w) => `${s.name} ${s.host}`.toLowerCase().includes(w)))
  }, [sites, q, show, section, attentionOnly])
  const key = `d:${String(domain).padStart(3, '0')}`
  return (
    <div data-testid="site-list">
      <h6 className="powers-inside">Websites <span className="powers-count">{count ? `${count.on} of ${count.total} on` : sites?.length ?? ''}</span>{sites ? <span className="powers-hint" data-testid="site-totals"> · {sites.length} {sites.some((s) => s.key?.startsWith('r:')) ? 'sources' : 'websites'} · {sites.reduce((n, s) => n + (s.links ?? 0), 0)} links</span> : null}</h6>
      <div className="powers-toolbar">
        <TriSwitch state={tri(count)} label="All websites of this domain" disabled={busy} onChange={(on) => onToggle(key, on)} />
        <span className="powers-hint">All {count?.total ?? ''} websites</span>
        <input aria-label="Search websites" placeholder="Search websites" value={q} onChange={(e) => setQ(e.target.value)} />
        {sections.length > 1 ? <select aria-label="Section" value={section} onChange={(e) => setSection(e.target.value)}><option value="">All sections</option>{sections.map((x) => <option key={x} value={x}>{x.replace(/^[^\p{L}\p{N}]+/u, '')}</option>)}</select> : null}
        <select aria-label="Show" value={show} onChange={(e) => setShow(e.target.value as Show)}><option value="all">All</option><option value="on">On</option><option value="off">Off</option></select>
        <button type="button" data-testid="filter-attention" aria-pressed={attentionOnly} className="powers-open" onClick={() => setAttentionOnly((v) => !v)}>Needs attention</button>
      </div>
      {error ? <p className="powers-error" role="alert">{error}</p> : null}
      {!sites && !error ? <p className="powers-empty" role="status">Loading websites…</p> : null}
      {sites && shown.length === 0 ? <p className="powers-empty">Nothing matches.</p> : null}
      <ul className="powers-list">{shown.map((s) => <Row key={s.id} api={api} site={s} busy={busy} extra={extra} onToggle={(on) => onToggle(s.key ?? `s:${s.id}`, on)} />)}</ul>
    </div>
  )
}
