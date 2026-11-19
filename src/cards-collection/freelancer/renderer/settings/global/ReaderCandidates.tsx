import React, { useEffect, useState } from 'react'
import type { ReaderCandidate } from '../../../../../shared/contracts/ipc/website-scrapers-api'

/** Websites that are on but read only through the generic reader and would do better with a folder of their own, with the command that makes it. Sites that refuse are never listed. */
export function ReaderCandidates({ refreshKey }: { refreshKey: unknown }): React.JSX.Element | null {
  const [list, setList] = useState<ReaderCandidate[]>([])
  useEffect(() => {
    window.api.websiteScrapers.candidates().then((r) => { if (r.ok) setList(r.value) }).catch(() => undefined)
  }, [refreshKey])
  if (list.length === 0) return null
  return (
    <details className="powers-note" data-testid="reader-candidates">
      <summary>{list.length} website{list.length === 1 ? '' : 's'} would do better with a reader of their own</summary>
      <ul className="powers-list">
        {list.slice(0, 30).map((c) => (
          <li key={c.id} className="powers-row powers-site">
            <span className="powers-icon" aria-hidden>🔧</span>
            <span className="powers-name"><b>{c.name}</b><small className="powers-reason">{c.host} · {c.why}</small>
              <small className="powers-reason"><code>node scripts/new-site.mjs {c.id} --feed &lt;feed url&gt; --fixture &lt;saved feed file&gt;</code></small></span>
            <span className="powers-pill">{c.need === 'broken' ? 'Not working' : 'No feed'}</span><span />
          </li>
        ))}
      </ul>
    </details>
  )
}
