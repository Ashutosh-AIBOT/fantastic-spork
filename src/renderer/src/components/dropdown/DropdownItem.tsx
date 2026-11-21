import React from 'react'

/** One choice in a top-bar dropdown: same look everywhere, a tick on the chosen one and a small spinner while the switch to it is in progress. */
export function DropdownItem({ selected = false, pending = false, disabled = false, radio = true, testId, onSelect, children }: { selected?: boolean; pending?: boolean; disabled?: boolean; /** A choice among several (tick) or a plain action. */ radio?: boolean; testId?: string; onSelect: () => void; children: React.ReactNode }): React.JSX.Element {
  return (
    <button type="button" role={radio ? 'menuitemradio' : 'menuitem'} aria-checked={radio ? selected : undefined} aria-busy={pending || undefined} disabled={disabled} data-testid={testId} className={`cosmic-navbar-dropdown-item${selected ? ' is-selected' : ''}${pending ? ' is-pending' : ''}`} onClick={onSelect}>
      <span>{children}</span>
      {pending ? <span className="cosmic-navbar-spinner" aria-hidden /> : selected ? <span className="cosmic-navbar-check">✓</span> : null}
    </button>
  )
}
