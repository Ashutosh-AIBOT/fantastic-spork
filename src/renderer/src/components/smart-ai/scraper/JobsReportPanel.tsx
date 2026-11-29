import React, { useEffect, useState } from 'react'
import type { JobsReport } from '../../../../../shared/scraper-control'

/** How much the job scrapers read each day, how long it takes, and how many new jobs match this person's choices. */
export function JobsReportPanel({ personId, refreshKey }: { personId: string; refreshKey: string }): React.JSX.Element {
  const [r, setR] = useState<JobsReport | null>(null); const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    void window.api?.collections?.scraperJobsReport?.(personId).then((x) => { if (!live) return; if (x?.ok) { setR(x.value); setErr(null) } else if (x) setErr(x.error) }).catch(() => undefined)
    return () => { live = false }
  }, [personId, refreshKey])
  return (
    <section className="xs-sec" aria-label="Jobs report" data-testid="jobs-report">
      <h3>What the job scrapers do each day</h3>
      {err ? <p role="alert" className="u-muted">{err}</p> : null}
      {r ? <>
        <p className="u-muted">{r.sitesRan} job sites have run · {r.distinctJobs.toLocaleString()} different jobs stored (duplicates merged) · {r.neverRun} job sites exist that have never run · the busiest day's reading took about {r.longestPassMin} min from first to last site.</p>
        <table className="xs-table"><thead><tr><th>Day</th><th>Sites</th><th>Jobs read</th><th>New</th><th>Failed</th><th>s / site</th><th>Match you</th></tr></thead>
          <tbody>{r.days.map((d) => <tr key={d.day} data-testid={`jr-${d.day}`}><td>{d.day}</td><td>{d.sites}</td><td>{d.read.toLocaleString()}</td><td>{d.fresh.toLocaleString()}</td><td>{d.failed}</td><td>{d.avgSec}</td><td><b>{d.matching.toLocaleString()}</b></td></tr>)}</tbody></table>
      </> : <p className="u-muted">Reading the run records…</p>}
    </section>
  )
}
