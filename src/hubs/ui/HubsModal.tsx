import React from 'react'
import { CreateHub } from './CreateHub'
import { HubList } from './HubList'
import { HubPage } from './HubPage'
import { useHubs } from './use-hubs'

export interface HubsModalProps { open: boolean; onClose: () => void; companyId: string; readOnly?: boolean }

/** Collection hubs of one company: list on the left, create form or hub page on the right. */
export function HubsModal({ open, onClose, companyId, readOnly = false }: HubsModalProps): React.JSX.Element | null {
  const c = useHubs(companyId, open)
  if (!open) return null
  return (
    <div className="platform-settings-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }} style={{ zIndex: 1250 }}>
      <div className="hubs-panel" role="dialog" aria-modal="true" aria-label="Collection hubs">
        <header className="hubs-head"><h3>Collection hubs</h3><button type="button" className="btn ghost" onClick={onClose}>✕ Close</button></header>
        {c.error ? <p role="alert" className="powers-error">{c.error}</p> : null}
        <div className="hubs-body">
          <HubList c={c} readOnly={readOnly} />
          <div className="hubs-main">
            {c.creating ? <CreateHub c={c} /> : c.selected ? <HubPage c={c} readOnly={readOnly} /> : <p className="powers-empty">Choose a hub, or create one. A hub joins cards of different profiles of this working space; each card keeps its own agent and logins.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
