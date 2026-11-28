import React from 'react'
import { useDropdown } from './useDropdown'

interface Props {
  testId: string
  ariaLabel: string
  title?: string
  icon: React.ReactNode
  label: React.ReactNode
  /** Looks lit (default) or plain. */
  active?: boolean
  /** The position in the Information levels of the top bar. */
  infoLevel?: number
  /** Extra class of the container (cosmos-level, void-slot ...). */
  containerClass?: string
  buttonClass?: string
  menuClass?: string
  /** Hides the small arrow (a locked level). */
  noArrow?: boolean
  /** The button does nothing (a locked level). */
  locked?: boolean
  /** The menu: gets `close` to call after a choice. */
  children: (close: () => void) => React.ReactNode
  /** Small mark after the label, outside it (the green You are here dot). */
  badge?: React.ReactNode
  /** Rendered after the menu inside the same container (windows opened from it). */
  after?: React.ReactNode
}

/** The one top-bar dropdown: a button (icon, label, arrow) and, when open, a menu that fades in. Click outside, Escape and the arrow keys come from `useDropdown`. */
export function Dropdown({ testId, ariaLabel, title, icon, label, active = true, infoLevel, containerClass, buttonClass, menuClass, noArrow, locked, badge, children, after }: Props): React.JSX.Element {
  const { open, toggle, close, ref } = useDropdown()
  const tooltipText = (typeof label === 'string' && label.trim() ? label : undefined) ?? title ?? ariaLabel
  return (
    <div className={`cosmic-navbar-selector-container${containerClass ? ` ${containerClass}` : ''}`} data-info-level={infoLevel} ref={ref}>
      <button type="button" className={buttonClass ?? `cosmic-navbar-selector-btn${active ? ' is-active' : ''}`} aria-label={ariaLabel} aria-expanded={open} title={title} data-tooltip={tooltipText} data-testid={testId} onClick={() => { if (!locked) toggle() }}>
        <span className="cosmic-navbar-selector-icon">{icon}</span>
        {label ? <span className="cosmic-navbar-selector-label">{label}</span> : null}{badge}
        {noArrow ? null : <span className="cosmic-navbar-selector-arrow">▾</span>}
      </button>
      {open && !locked ? <div className={`cosmic-navbar-dropdown-menu${menuClass ? ` ${menuClass}` : ''}`} role="menu">{children(close)}</div> : null}
      {after}
    </div>
  )
}
