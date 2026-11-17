import React from 'react'
import { useHubsUi } from './hubs-ui-store'

/** A sidebar button that opens the collection hubs window. */
export function OpenHubsButton(): React.JSX.Element {
  const show = useHubsUi((s) => s.show)
  return (
    <button type="button" className="nav-action-compact-btn" onClick={show} title="Collection hubs: join cards of different profiles" aria-label="Collection hubs">
      <span className="nav-btn-icon">🧩</span>
      <span className="nav-btn-text">Hubs</span>
    </button>
  )
}
