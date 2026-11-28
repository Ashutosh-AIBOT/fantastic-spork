import React from 'react'
import { useWorld } from '../lib/world'

/** A thin line at the top of the window while the world or space is being switched. The old screen stays under it until the new one is ready. */
export function WorldSwitchBar(): React.JSX.Element | null {
  const switching = useWorld((s) => s.switching)
  if (!switching) return null
  return <div role="progressbar" aria-label="Switching" data-testid="world-switching" className="world-switch-bar" style={{ zIndex: 'var(--z-tooltip)' }} />
}
