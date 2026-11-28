import React from 'react'

export interface MenuItemProps { icon: string; label: string; hint?: string; active?: boolean; onClick: () => void; testId?: string }

/** One row of the avatar menu: icon, label, optional hint, and a check mark when it is the current choice. */
export function MenuItem({ icon, label, hint, active, onClick, testId }: MenuItemProps): React.JSX.Element {
  return (
    <button type="button" className={`cosmic-popover-item${active ? ' is-active' : ''}`} onClick={onClick} data-testid={testId}>
      <span className="cosmic-icon-sm" style={{ display: 'inline-flex' }}>{icon}</span>
      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: active ? 600 : 400 }}>{label}</span>
      {hint ? <span className="u-muted" style={{ fontSize: '11px' }}>{hint}</span> : null}
      {active ? <span className="u-dyn-fg" style={{ fontSize: '11px', '--dyn-fg': 'var(--menu-selected-marker)', fontWeight: 700 }}>✓</span> : null}
    </button>
  )
}

export function MenuSection({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="cosmic-popover-section" data-testid={`menu-section-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="cosmic-popover-section-title">{title}</div>
      {children}
    </div>
  )
}

/** A small button for actions that do not need a full row; several sit side by side. */
export function Chip({ icon, label, onClick, testId, active }: { icon: string; label: string; onClick: () => void; testId?: string; active?: boolean }): React.JSX.Element {
  return (
    <button type="button" className={`avatar-chip${active ? ' is-active' : ''}`} onClick={onClick} data-testid={testId}>
      <span aria-hidden>{icon}</span>
      <span>{label}</span>
    </button>
  )
}

/** Two or three choices in one row; the current one is highlighted. */
export function Segmented({ options, value }: { options: Array<{ id: string; icon: string; label: string; onClick: () => void; testId: string }>; value: string }): React.JSX.Element {
  return (
    <div className="avatar-segmented">
      {options.map((o) => (
        <button key={o.id} type="button" className={`avatar-seg${o.id === value ? ' is-active' : ''}`} aria-pressed={o.id === value} onClick={o.onClick} data-testid={o.testId}>
          <span aria-hidden>{o.icon}</span> {o.label}
        </button>
      ))}
    </div>
  )
}
