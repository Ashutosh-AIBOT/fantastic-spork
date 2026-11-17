import React from 'react'
import type { HubsCtx } from './use-hubs'

export function HubList({ c, readOnly }: { c: HubsCtx; readOnly: boolean }): React.JSX.Element {
  return (
    <nav className="hubs-list" aria-label="Collection hubs">
      <h4>Collection hubs</h4>
      {c.hubs === null ? <p className="powers-hint">Loading hubs…</p> : null}
      {c.hubs?.length === 0 ? <p className="powers-empty">No hubs yet. A hub joins cards of different profiles of this working space.</p> : null}
      <ul>
        {c.hubs?.map((h) => (
          <li key={h.id}>
            <button type="button" className={`powers-group${c.selected === h.id ? ' is-active' : ''}`} onClick={() => { c.setCreating(false); c.setSelected(h.id) }}>
              {h.name}<span className="hubs-count">{h.memberCardIds.length} {h.memberCardIds.length === 1 ? 'card' : 'cards'}</span>
            </button>
          </li>
        ))}
      </ul>
      {readOnly ? <p className="powers-note">The Observer can look but not change.</p> : <button type="button" className="btn" onClick={c.startCreate}>+ New hub</button>}
    </nav>
  )
}
