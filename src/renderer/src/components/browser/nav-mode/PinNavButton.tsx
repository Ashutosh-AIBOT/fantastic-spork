import React from 'react'
import { useNavPin } from '../../../lib/nav-pin'

/** The pin at the start of the navbar buttons: pin = all buttons stay open, unpin = they shrink to small icons (open on hover). It never moves. */
export function PinNavButton(): React.JSX.Element {
  const { pinned, toggle } = useNavPin()
  return (
    <button
      type="button"
      className={`navbar-pin-btn${pinned ? ' is-pinned' : ''}`}
      aria-pressed={pinned}
      aria-label={pinned ? 'Unpin navbar buttons' : 'Pin navbar buttons open'}
      title={pinned ? 'Unpin: shrink the buttons to small icons' : 'Pin: keep all buttons open'}
      data-testid="navbar-pin"
      onClick={toggle}
    >
      <span aria-hidden>{pinned ? '📌' : '📍'}</span>
    </button>
  )
}
