import React from 'react'
import sky from '../../assets/void-sky.jpg'

/** The Absolute Void: one page that is only the artwork, filling the whole screen. The round logo lives in the dropdown, not here. */
export function VoidPage({ top }: { top: number }): React.JSX.Element {
  return <div className="info-page void-sky" role="dialog" aria-modal="true" aria-label="The Void" data-testid="void-page" style={{ top, backgroundColor: '#05030d', backgroundImage: `url(${sky})` }} />
}
