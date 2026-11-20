import React from 'react'
import { VoidMark } from './VoidMark'

/** The Absolute Void: one plain page in the app with the Void as a still circle and nothing else. */
export function VoidPage({ top }: { top: number }): React.JSX.Element {
  return (
    <div className="info-page" role="dialog" aria-modal="true" aria-label="The Void" data-testid="void-page" style={{ top, display: 'grid', placeItems: 'center', background: '#05030d' }}>
      <VoidMark size={Math.min(560, Math.max(240, Math.round((window.innerHeight - top) * 0.78)))} big title="The Void" />
    </div>
  )
}
