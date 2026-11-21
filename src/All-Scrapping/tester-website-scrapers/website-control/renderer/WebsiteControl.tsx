import React, { useState } from 'react'
import { ItemsTab } from './ItemsTab'
import { LogsTab } from './LogsTab'
import { OverviewTab } from './OverviewTab'
import { PowersTab } from './PowersTab'
import { ScheduleTab } from './ScheduleTab'
import { HEALTH_LABEL } from './format'
import { useSite } from './use-site'

type Tab = 'overview' | 'schedule' | 'powers' | 'logs' | 'items'

/** The control page of one website, built like the Slack and Naukri ones: a header with its health and Run now, a rail of options with counters, and the chosen page. */
export function WebsiteControlPanel({ siteId, siteName, projectName = '', onClose }: { siteId: string; siteName?: string; projectName?: string; onClose?: () => void }): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('overview')
  const site = useSite(siteId); const d = site.detail
  const items: Array<[Tab, string, string, string]> = [['overview', '📊', 'Overview', String(d?.stats?.total ?? d?.itemCount ?? 0)], ['schedule', '⏱️', 'Schedule', d ? `${d.rule.timesPerDay}/day` : ''], ['powers', '⚡', 'Power', d?.on ? 'on' : 'off'], ['logs', '🕷️', 'Logs', String(site.runs.length)], ['items', '📄', 'Scraped', String(site.items.length)]]
  return (
    <section className="nk-ctl" aria-label="Website control" data-testid="website-control-panel">
      <header className="nk-ctl-head">
        <div className="nk-ctl-title"><span className="nk-ctl-icon" aria-hidden>🌐</span><div><h2>{siteName ?? d?.name ?? 'Website'}</h2><small>{projectName ? `${projectName} · ` : ''}{d?.host ?? ''}{d ? ` · ${HEALTH_LABEL[d.health.health]}` : ''}</small></div></div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="nk-primary" disabled={site.busy || d?.running} onClick={() => void site.runNow()} data-testid="wc-run">{d?.running ? 'Reading…' : 'Run now'}</button>
          {onClose ? <button type="button" onClick={onClose}>Close</button> : null}
        </div>
      </header>
      <div className="nk-ctl-body">
        <aside className="nk-ctl-nav" aria-label="Control options"><div className="nk-ctl-label">Control options</div>
          <div role="tablist" className="nk-ctl-tabs">{items.map(([id, icon, label, count]) => <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)}><span>{icon} {label}</span><em>{count}</em></button>)}</div>
        </aside>
        <main className="nk-ctl-main">
          {site.error ? <p role="alert" className="nk-error">{site.error}</p> : null}
          {site.missing ? <p className="nk-empty">This website is not in the list.</p> : !d ? <p className="nk-empty">Loading…</p>
            : tab === 'overview' ? <OverviewTab d={d} /> : tab === 'schedule' ? <ScheduleTab key={d.rule.timesPerDay + d.rule.from} d={d} busy={site.busy} onSave={(r) => void site.setRule(r)} />
            : tab === 'powers' ? <PowersTab d={d} busy={site.busy} onToggle={(on) => void site.setOn(on)} /> : tab === 'logs' ? <LogsTab runs={site.runs} /> : <ItemsTab siteId={site.detail?.id ?? siteId} version={site.items.length} />}
        </main>
      </div>
    </section>
  )
}
