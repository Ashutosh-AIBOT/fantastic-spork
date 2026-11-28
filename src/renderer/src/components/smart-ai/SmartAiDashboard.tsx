import React from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useLaptopStatus } from './use-laptop-status'

const gb = (b: number): string => `${(b / 1e9).toFixed(1)} GB`
const AGENT_TAB: Record<string, string> = { hermes: 'hermes', paperclip: 'paperclip', openclaw: 'openclaw' }

/** The Dashboard of a Smart AI card: how this laptop is right now, and the agents on it (Hermes, OpenClaw, Paperclip) with a button that opens each as its tab. Read only. */
export function SmartAiDashboard({ project }: { project: DashboardProject }): React.JSX.Element {
  const { status, error } = useLaptopStatus(); const h = status?.health
  const open = (id: string): void => { void window.api?.profiles?.setEmbedVisible?.(true); useDashboardStore.getState().setBasicNavigation(project.id, `c:preset:${AGENT_TAB[id]}`) }
  return (
    <section aria-label="This laptop and its agents" data-testid="smart-ai-dashboard" className="s-56f5e496">
      <h3 className="s-b56726fe">This laptop and its agents</h3>
      {error ? <p role="alert" className="u-bad">{error}</p> : null}
      <div className="s-420438c9" data-testid="smart-ai-health">
        {h ? (
          <>
            <div className="u-card s-401381be"><small>CPU</small><b className="s-db55afd5">{h.cpuPct === null ? '…' : `${h.cpuPct}%`}</b><small className="powers-hint">load {h.load[0].toFixed(2)} on {h.cores} cores</small></div>
            <div className="u-card s-401381be"><small>Memory</small><b className="s-db55afd5">{h.memTotal ? Math.round(h.memUsed / h.memTotal * 100) : 0}%</b><small className="powers-hint">{gb(h.memUsed)} of {gb(h.memTotal)}</small></div>
            {h.disks.slice(0, 2).map((d) => <div key={d.mount} className="u-card s-401381be"><small>Disk {d.mount}</small><b className="s-db55afd5">{d.pct}%</b><small className="powers-hint">{gb(d.size - d.used)} free</small></div>)}
            {h.temps.length ? <div className="u-card s-401381be"><small>Temperature</small><b className="s-db55afd5">{Math.max(...h.temps.map((t) => t.c))}°C</b><small className="powers-hint">hottest sensor</small></div> : null}
          </>
        ) : <p className="powers-hint">Reading this laptop…</p>}
      </div>
      {h ? <ul className="s-d8d6818f" data-testid="smart-ai-notes">{h.notes.map((n, i) => <li key={i} className="u-dyn-fg" style={{ '--dyn-fg': n.level === 'bad' ? 'var(--danger)' : n.level === 'warn' ? 'var(--warning)' : 'var(--success)' }}>{n.text}</li>)}</ul> : null}
      <h4 className="s-49f97526">Agents on this laptop</h4>
      <div className="s-4699da6b">
        {(status?.agents ?? []).filter((a) => a.installed).map((a) => (
          <div key={a.id} className="u-card s-401381be" data-testid={`agent-tile-${a.id}`}>
            <b>{a.name}</b><small className={[(a.running ? 'u-ok' : 'u-muted')].filter(Boolean).join(' ')}>{a.running ? '● running' : '○ not running'}{a.version ? ` · ${a.version}` : ''}</small>
            <button type="button" className="btn btn-secondary btn-sm s-fafcf8f3" onClick={() => open(a.id)}>Open {a.name}</button>
          </div>
        ))}
      </div>
    </section>
  )
}
