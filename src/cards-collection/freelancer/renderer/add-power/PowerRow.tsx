import React from 'react'
import type { PowerRow as Row } from '../../../../shared/contracts/collections'
import { STATE_LABEL, STATE_TONE } from './powers-view'

/** One power with its state and a switch. `meta` is a short line under the name (for example "30 people"). */
export function PowerRow({ row, saving, meta, onOpen, onToggle }: { row: Row; saving: boolean; meta?: string; onOpen?: () => void; onToggle: (on: boolean) => void }): React.JSX.Element {
  const on = row.state !== 'not-added'
  return (
    <li className="powers-row" data-testid={`power-${row.id}`}>
      <span className="powers-icon" aria-hidden="true">{row.icon}</span>
      <span className="powers-name">
        {onOpen ? <button type="button" className="powers-open" onClick={onOpen} title="See what is inside this folder"><b>{row.name}</b> ▸</button> : <b>{row.name}</b>}
        {meta ? <small className="powers-reason">{meta}</small> : null}
        {row.reason ? <small className="powers-reason">{row.reason}</small> : null}
      </span>
      <span className={`powers-pill powers-pill--${STATE_TONE[row.state]}`}>{saving ? 'Saving…' : STATE_LABEL[row.state]}</span>
      <button type="button" role="switch" aria-checked={on} aria-label={`${row.name} power`} disabled={saving}
        className={`powers-switch${on ? ' is-on' : ''}`} onClick={() => onToggle(!on)} />
    </li>
  )
}
