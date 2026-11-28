import React from 'react'
import type { ScraperItem, ScraperStats } from '../../../../shared/contracts/ipc'
import type { ScrapingSite } from '../../../../shared/contracts/collections'
import { useSuiteControlStore } from '../../../../renderer/src/lib/suite-control-store'

const DOT: Record<string, string> = { healthy: 'var(--success)', degraded: 'var(--warning)', broken: 'var(--danger)', blocked: 'var(--warning)' }
const LABEL: Record<string, string> = { custom: 'Own reader', pending: 'Reads its page or feed', blocked: 'Blocked', tool: 'Tool only' }
const ago = (t: number | null | undefined): string => { if (!t) return 'not read yet'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }

export interface Tile { host: string; rows: ScrapingSite[]; first: ScrapingSite }
/** The card's websites grouped by the website each page belongs to (several pages of one site share its numbers). */
export const tilesOf = (sites: readonly ScrapingSite[]): Tile[] => { const by = new Map<string, ScrapingSite[]>(); for (const s of sites) by.set(s.host, [...(by.get(s.host) ?? []), s]); return [...by.entries()].map(([host, rows]) => ({ host, rows, first: rows[0]! })) }

/** One tile for each website of the card: what it is (own reader, blog, tool only, blocked and why), how it is doing, its numbers and its latest titles, with Run now and Control. */
export function SiteTiles({ tiles, stats, items, projectName, onRun }: { tiles: Tile[]; stats: Record<string, ScraperStats>; items: Record<string, ScraperItem[]>; projectName: string; onRun: (host: string) => void }): React.JSX.Element {
  return (
    <div data-testid="site-tiles" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
      {tiles.map((t) => {
        const st = stats[t.first.id]; const off = t.first.status === 'blocked' || t.first.status === 'tool'; const latest = (items[t.host] ?? []).slice(0, 3)
        return (
          <article key={t.host} data-testid={`tile-${t.host}`} style={{ padding: 14, borderRadius: 14, background: 'var(--surface-2)', display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
              <b style={{ overflowWrap: 'anywhere' }}>{t.first.name}{t.rows.length > 1 ? <small style={{ opacity: 0.6 }}> +{t.rows.length - 1} more pages</small> : null}</b>
              <span className={`powers-pill${off ? ' powers-pill--bad' : ''}`} style={{ whiteSpace: 'nowrap' }}>{LABEL[t.first.status] ?? t.first.status}</span>
            </header>
            <small className="powers-hint">{t.host}{t.rows.some((r) => r.on) ? '' : ' · off'}</small>
            {t.first.reason ? <small style={{ color: 'var(--warning)' }} data-testid={`reason-${t.host}`}>{t.first.reason}</small> : t.first.note ? <small className="powers-hint">{t.first.note}</small> : null}
            {off ? null : (
              <>
                <div style={{ display: 'flex', gap: 14, fontSize: 13 }}>
                  <span><b>{st?.total ?? 0}</b> stored</span><span><b>{st?.new7d[0] ?? 0}</b> new today</span>
                  <span style={{ color: st ? DOT[st.health] : undefined }}>● {st ? st.health : 'not read'}</span>
                </div>
                <small className="powers-hint">last read {ago(st?.lastRunAt)}</small>
                {latest.length ? <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12.5 }}>{latest.map((i) => <li key={i.url + i.title}><a href={i.url} target="_blank" rel="noreferrer noopener">{i.title}</a></li>)}</ul> : null}
              </>)}
            <footer style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
              {off ? null : <button type="button" className="powers-open" data-testid={`run-${t.host}`} onClick={() => onRun(t.host)}>Run now</button>}
              <button type="button" className="powers-open" onClick={() => useSuiteControlStore.getState().openSuite({ suiteId: 'website-control', projectId: 'global', projectName, siteId: t.host, siteName: t.first.name })}>Control</button>
            </footer>
          </article>)
      })}
    </div>
  )
}
