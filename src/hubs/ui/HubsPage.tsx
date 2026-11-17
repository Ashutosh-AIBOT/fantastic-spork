import React from 'react'
import { CreateHub } from './CreateHub'
import { HubList } from './HubList'
import { HubPage } from './HubPage'
import { useHubs } from './use-hubs'

/** The same hub screens as the Hubs window (list, create, hub page), shown inline as the main page. */
export function HubsPage({ companyId, readOnly = false }: { companyId: string; readOnly?: boolean }): React.JSX.Element {
  const c = useHubs(companyId, true)
  return (
    <section className="hubs-panel" style={{ width: '100%', height: '100%', maxWidth: 'none' }} aria-label="Profile Card Hub" data-testid="hubs-page">
      <header className="hubs-head"><h3>Profile Card Hub</h3></header>
      {c.error ? <p role="alert" className="powers-error">{c.error}</p> : null}
      <div className="hubs-body">
        <HubList c={c} readOnly={readOnly} />
        <div className="hubs-main">
          {c.creating ? <CreateHub c={c} /> : c.selected ? <HubPage c={c} readOnly={readOnly} /> : <p className="powers-empty">Choose a hub, or create one. A hub joins cards of different profiles of this working space; each card keeps its own agent and logins.</p>}
        </div>
      </div>
    </section>
  )
}
