import React from 'react'
import { useNavPin, type NavSize } from '../../../lib/nav-pin'

const INFO: Record<NavSize, { icon: string; now: string; next: string }> = {
  compact: { icon: '📍', now: 'Small icons', next: 'Fit all dropdowns to the bar' },
  fit: { icon: '📌', now: 'Fitted to the bar', next: 'Show the dropdowns at full size' },
  full: { icon: '📌', now: 'Full size', next: 'Shrink the dropdowns to small icons' }
}

/** The pin at the start of the dropdowns. Each click changes their size: small round icons, then fitted to the bar, then full size, then back to icons. Its colour shows the size. It never moves. */
export function PinNavButton(): React.JSX.Element {
  const { size, cycle } = useNavPin()
  const info = INFO[size]
  const label = `Dropdowns: ${info.now}. Click: ${info.next}`
  return (
    <button type="button" className="navbar-pin-btn" data-mode={size} aria-label={label} data-tooltip={label} data-testid="navbar-pin" onClick={cycle}>
      <span aria-hidden>{info.icon}</span>
    </button>
  )
}
