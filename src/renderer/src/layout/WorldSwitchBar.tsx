import React from 'react'
import { useWorld } from '../lib/world'

/** A thin line at the top of the window while the world or space is being switched. The old screen stays under it until the new one is ready. */
export function WorldSwitchBar(): React.JSX.Element | null {
  const switching = useWorld((s) => s.switching)
  if (!switching) return null
  return <div role="progressbar" aria-label="Switching" data-testid="world-switching" style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 2, zIndex: 100000, background: 'linear-gradient(90deg, transparent, #8b5cf6, #38bdf8, transparent)', backgroundSize: '200% 100%', animation: 'world-switch-slide 0.9s linear infinite' }} />
}
