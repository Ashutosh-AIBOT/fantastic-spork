import React from 'react'
import type { HubsCtx } from './use-hubs'

export function ActivityTab({ c }: { c: HubsCtx }): React.JSX.Element {
  return (
    <div>
      <p className="powers-hint">The last 15 minutes of this hub. Message text and keys are never shown.</p>
      {c.activity.length === 0 ? <p className="powers-empty">Nothing happened in the last 15 minutes.</p> : null}
      <ul className="powers-list">
        {[...c.activity].reverse().map((e) => (
          <li key={e.id} className="hubs-member">
            <div><strong>{e.event}</strong><span className="powers-reason"> {new Date(e.ts).toLocaleTimeString()}{e.reason ? ` · ${e.reason}` : ''}</span></div>
            <span className={`powers-pill powers-pill--${e.outcome === 'ok' ? 'ok' : e.outcome === 'denied' ? 'warn' : 'bad'}`}>{e.outcome}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
