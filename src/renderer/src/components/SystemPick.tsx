import React from 'react'
import { useDashboardStore } from '../hooks/useDashboard'

/**
 * What the main area shows in the system's world (WorldEScrapers) when no card is open and the Observer page is not chosen.
 * The older "Client projects" page (Add Project, Sync all, Slack setup) belongs to the owner's own cards and is never shown here.
 */
export function SystemPick(): React.JSX.Element {
  const cards = useDashboardStore((s) => s.snapshot?.projects.length ?? 0)
  return (
    <div data-testid="system-pick" role="status" style={{ flex: 1, display: 'grid', placeItems: 'center', padding: 32, color: 'var(--text-muted)', textAlign: 'center' }}>
      <div style={{ display: 'grid', gap: 8, maxWidth: 460 }}>
        <h2 style={{ margin: 0, color: 'var(--text)', fontFamily: 'var(--font-title)', fontSize: 20 }}>Choose a card</h2>
        <p style={{ margin: 0 }}>{cards.toLocaleString('en-US')} {cards === 1 ? 'card is' : 'cards are'} in this view. Open one from the sidebar to see its dashboard, or choose the Observer in the profile menu for an overview of the workspace.</p>
      </div>
    </div>
  )
}
