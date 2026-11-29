import React, { useEffect, useState } from 'react'
import { reportLine, type SyncReport } from '../../../../../shared/github-sync'

/** The latest daily GitHub sync and cleaning report as one line: shown on the morning banner (Profile Home) and the Observer strip (Workspace). */
export function SyncReportLine(): React.JSX.Element | null {
  const [r, setR] = useState<SyncReport | null | undefined>(undefined); const [on, setOn] = useState(false)
  useEffect(() => { let live = true; void window.api?.collections?.githubSyncState?.().then((x) => { if (live && x?.ok) { setOn(x.value.settings.enabled); setR(x.value.reports[0] ?? null) } }).catch(() => undefined); return () => { live = false } }, [])
  if (r === undefined) return null
  return <div className="u-muted" data-testid="sync-report-line">{!on ? '☁️ Daily GitHub sync and cleaning is off (Scraper Controller → GitHub & cleaning).' : r ? `☁️ ${r.day}: ${reportLine(r)}${r.errors[0] ? ` — ${r.errors[0]}` : ''}` : '☁️ Daily sync is on; it has not run yet.'}</div>
}
