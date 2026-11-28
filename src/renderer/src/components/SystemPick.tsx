import React from 'react'
import { useDashboardStore } from '../hooks/useDashboard'

/**
 * What the main area shows in the system's world (WorldEScrapers) when no card is open and the Observer page is not chosen.
 * The older "Client projects" page (Add Project, Sync all, Slack setup) belongs to the owner's own cards and is never shown here.
 */
export function SystemPick(): React.JSX.Element {
  const cards = useDashboardStore((s) => s.snapshot?.projects.length ?? 0)
  return (
    <div data-testid="system-pick" role="status" className="u-muted s-46accf8c">
      <div className="s-a5e6d9e3">
        <h2 className="u-text s-e5106ab0">Choose a card</h2>
        <p className="s-2a0ca835">{cards.toLocaleString('en-US')} {cards === 1 ? 'card is' : 'cards are'} in this view. Open one from the sidebar to see its dashboard, or choose the Observer in the profile menu for an overview of the workspace.</p>
      </div>
    </div>
  )
}
