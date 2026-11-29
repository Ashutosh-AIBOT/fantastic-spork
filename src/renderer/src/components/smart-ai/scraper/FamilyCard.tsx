import React from 'react'
import type { ControlView } from '../../../../../shared/scraper-control'

const ago = (t: number | null): string => { if (!t) return 'never'; const m = Math.round((Date.now() - t) / 60_000); return m < 1 ? 'just now' : m < 90 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }
export const WHAT_HAPPENS: Record<string, string> = {
  jobs: 'The job scrapers keep reading. Jobs that match your roles and years appear on Best jobs; the rest are hidden, never deleted.',
  companies: 'Company directory and funding items that touch your goals are kept in Important info.',
  events: 'Hackathons, conferences and deadlines that touch your goals are kept in Today news, and in Important info when they matter.',
  leads: 'Freelance work and requests that fit you appear on Leads and, when important, in Important info.',
  news: 'News and research that touch your goals are kept in Today news, and in Important info when they matter.'
}

/** One family: its switch, what switching it on does, and how it is doing today. */
export function FamilyCard({ f, onToggle }: { f: ControlView['families'][number]; onToggle: (on: boolean) => void }): React.JSX.Element {
  return (
    <section className="xs-sec sc-family" aria-label={f.title} data-testid={`sc-family-${f.id}`}>
      <label className="sc-head"><input type="checkbox" role="switch" checked={f.on} data-testid={`sc-switch-${f.id}`} onChange={(e) => onToggle(e.target.checked)} /><b>{f.icon} {f.title}</b><span className={`rc-badge ${f.on ? 'sc-on' : ''}`}>{f.on ? 'ON' : 'OFF'}</span></label>
      <p className="u-muted">{f.about}</p>
      <p className="u-muted">{WHAT_HAPPENS[f.id]}</p>
      <div className="xs-kpis">
        <span className="xs-kpi"><b className="xs-kpi-v">{f.sites}</b><small>sites</small></span><span className="xs-kpi"><b className="xs-kpi-v">{f.itemsToday}</b><small>read today</small></span>
        <span className="xs-kpi"><b className="xs-kpi-v">{f.newToday}</b><small>new today</small></span><span className="xs-kpi"><b className="xs-kpi-v">{f.failedToday}</b><small>failed today</small></span>
      </div>
      <small className="u-muted" data-testid={`sc-scope-${f.id}`}>{f.auto ? (f.readable ? `${f.readable} sites can be read · ${f.inScope} are switched on in the scrapers${f.on && f.inScope < f.readable ? ' (rolling out 50 at a time, about every 10 minutes)' : ''}.` : 'No site of this family can be read yet (the others are link lists).') : f.id === 'news' ? 'There are thousands of news sites: they are chosen by domain in the Scraping page. This switch controls what your agent reads from them.' : `${f.readable} sites can be read · ${f.inScope} are switched on.`}</small><br />
      <small className="u-muted">{f.sites === 0 ? 'No scraper of this family has run on this computer yet.' : `${f.ran} of ${f.sites} sites have run · last read ${ago(f.lastAt)}`}</small>
    </section>
  )
}
