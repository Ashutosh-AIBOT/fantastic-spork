import React from 'react'
import type { ScraperSiteRow } from '../../../../../shared/contracts/ipc'
import { HEALTH_COLOR, HEALTH_LABEL, ago, clock } from './format'

export interface SiteRowProps { row: ScraperSiteRow; busy: boolean; selected: boolean; onSelect: () => void; onRun: () => void; onToggle: (on: boolean) => void }

const cell: React.CSSProperties = { padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.06)', fontSize: 13 }

/** One site: health, last run, next planned run, item count, run-now and on/off. */
export function SiteRow({ row, busy, selected, onSelect, onRun, onToggle }: SiteRowProps): React.JSX.Element {
  const running = busy || row.running
  const last = row.lastRun
  return (
    <tr data-testid={`scraper-${row.id}`} onClick={onSelect} style={{ cursor: 'pointer', background: selected ? 'rgba(255,255,255,0.05)' : undefined }}>
      <td style={cell}><b>{row.name}</b><div style={{ opacity: 0.55, fontSize: 11 }}>{row.host} · {row.kind === 'job' ? 'jobs' : 'data'}</div></td>
      <td style={cell}><span style={{ color: HEALTH_COLOR[row.health.health] }} title={row.health.reason}>● {HEALTH_LABEL[row.health.health]}</span></td>
      <td style={cell}>{last ? <>{ago(last.at)}<div style={{ opacity: 0.55, fontSize: 11 }}>{last.outcome} · {last.items} items · {last.newItems} new</div></> : 'never'}</td>
      <td style={cell}>{row.enabled ? clock(row.nextRunAt) : 'off'}</td>
      <td style={cell}>{row.itemCount}</td>
      <td style={cell} onClick={(e) => e.stopPropagation()}>
        <button type="button" disabled={running} onClick={onRun} aria-label={`Run ${row.name} now`}>{running ? 'Running…' : 'Run now'}</button>{' '}
        <button type="button" role="switch" aria-checked={row.enabled} aria-label={`${row.name} schedule`} className={`powers-switch${row.enabled ? ' is-on' : ''}`} onClick={() => onToggle(!row.enabled)} />
      </td>
    </tr>
  )
}
