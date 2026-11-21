import React from 'react'
import sky from '../../assets/void-sky.jpg'
import { VoidMark } from './VoidMark'

/** The Absolute Void: one page with the whole screen as the Void's night sky (galaxies and planets) and the Void's own circle, unchanged, in the middle. */
export function VoidPage({ top }: { top: number }): React.JSX.Element {
  return (
    <div className="info-page void-sky" role="dialog" aria-modal="true" aria-label="The Void" data-testid="void-page" style={{ top, display: 'grid', placeItems: 'center', backgroundColor: '#05030d', backgroundImage: `url(${sky})` }}>
      <VoidMark size={Math.min(560, Math.max(240, Math.round((window.innerHeight - top) * 0.78)))} big title="The Void" />
    </div>
  )
}
