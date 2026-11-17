import React from 'react'
import type { HubsCtx } from './use-hubs'

export function TasksTab({ c }: { c: HubsCtx }): React.JSX.Element {
  const tasks = c.view!.tasks
  return (
    <div>
      {tasks.length === 0 ? <p className="powers-empty">No shared tasks yet. Tasks appear here once the Hub agent can send work to member cards (not built yet).</p> : null}
      <ul className="powers-list">
        {tasks.map((t) => (
          <li key={t.id} className="hubs-member">
            <div><strong>{t.text}</strong><span className="powers-reason"> {t.reason ?? t.result ?? ''}</span></div>
            <span className="powers-pill">{t.status}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
