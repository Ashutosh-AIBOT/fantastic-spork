import React from 'react'
import type { ScraperSiteDetail } from '../../../../shared/contracts/ipc'

/** The power of this website: on (read by the scheduler) or off. A whole domain or group is switched from the Add Power page. */
export function PowersTab({ d, busy, onToggle }: { d: ScraperSiteDetail; busy: boolean; onToggle: (on: boolean) => void }): React.JSX.Element {
  return (
    <div className="nk-tab" data-testid="wc-powers">
      <h3 className="nk-h3">⚡ Power</h3>
      <p className="nk-note">This website is <b>{d.on ? 'on' : 'off'}</b>{d.domain !== null ? ` (domain ${d.domain})` : ''}. Switch it on to let the scheduler read it; off stops reading and keeps what was stored until the daily clean-up.</p>
      <label className="powers-toolbar"><input type="checkbox" aria-label="Read this website" checked={d.on} disabled={busy} onChange={(e) => onToggle(e.target.checked)} data-testid="wc-power" /> Read this website</label>
      <p className="nk-note">To switch a whole domain or group, use the Add Power page (the ⚡ button of the card).</p>
    </div>
  )
}
