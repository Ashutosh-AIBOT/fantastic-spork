import React, { useEffect, useRef, useState } from 'react'
import { SYSTEM_USERS } from '../../../../../shared/system'
import { useSystemUi } from '../../../lib/system-ui'

/** The System dropdown (where People is for your own accounts): the users the system made itself. Nobody can add, rename or remove them; there is no Create account here. */
export function SystemButton(): React.JSX.Element {
  const [open, setOpen] = useState(!useSystemUi.getState().active)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const user = SYSTEM_USERS[0]
  return (
    <div className="cosmic-navbar-selector-container" data-info-level={6} ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn is-active" aria-label="System selector" aria-expanded={open} data-testid="system-btn" title="System: the users the system made" onClick={() => setOpen((o) => !o)}>
        <span className="cosmic-navbar-selector-icon">{user.icon}</span>
        <span className="cosmic-navbar-selector-label">{user.name}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          <div className="cosmic-navbar-dropdown-header">System</div>
          {SYSTEM_USERS.map((u) => (
            <button key={u.id} type="button" role="menuitem" disabled={!u.ready} data-testid={`system-user-${u.id}`} className="cosmic-navbar-dropdown-item" onClick={() => { setOpen(false); useSystemUi.getState().choose() }}>
              <span>{u.icon} {u.name}{u.ready ? '' : ' · coming soon'}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
