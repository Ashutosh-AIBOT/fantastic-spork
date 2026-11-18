import React from 'react'
import { useNaukri } from './use-naukri'

/** The numbers at the top of the right rail for the Naukri tab: found today, found in total, applied today, applied in total. */
export function NaukriRailStats(): React.JSX.Element {
  const { state } = useNaukri()
  const s = state?.stats
  return (
    <div className="nk-rail" data-testid="naukri-rail-stats">
      <div className="nk-rail-title">📊 Naukri today{state?.running ? <span className="nk-chip is-live"><span className="nk-dot" />running</span> : null}</div>
      <div className="nk-rail-grid">
        {([['Scraped today', s?.scrapedToday], ['Scraped total', s?.scrapedTotal], ['Applied today', s?.appliedToday], ['Applied total', s?.appliedTotal]] as const).map(([l, v]) => (
          <div key={l}><b>{v ?? '–'}</b><span>{l}</span></div>
        ))}
      </div>
    </div>
  )
}
