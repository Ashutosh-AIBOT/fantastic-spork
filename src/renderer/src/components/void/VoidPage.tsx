import React from 'react'
import { CosmosCardContent } from '../cosmos-card'

/** The Absolute Void overlay: renders the full Void Card instead of a plain background image. */
export function VoidPage({ top }: { top: number }): React.JSX.Element {
  return (
    <div
      className="info-page"
      role="dialog"
      aria-modal="true"
      aria-label="The Void"
      data-testid="void-page"
      style={{ top, backgroundColor: 'var(--bg)', display: 'flex', flexDirection: 'column' }}
    >
      <CosmosCardContent overrideLevel="void" />
    </div>
  )
}
