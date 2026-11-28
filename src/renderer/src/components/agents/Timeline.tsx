import React from 'react'
import { formatIst, formatIstDate } from '../../../../shared/ist-time'
import type { TimelineEntry } from '../../../../shared/research'

/** A dated list: when it happened, what, the source and its link, the date the source gives, and when it was read (times in IST). */
export function Timeline({ entries }: { entries: TimelineEntry[] }): React.JSX.Element {
  return (
    <ol data-testid="timeline" style={{ listStyle: 'none', padding: 0, margin: '6px 0', display: 'grid', gap: 8 }}>
      {entries.map((e, i) => (
        <li key={i} className="u-dyn-bl" style={{ '--dyn-bl': '2px solid var(--accent)', paddingLeft: 10 }}>
          <div className="u-accent" style={{ fontWeight: 700 }}>{e.dateLabel}</div>
          <div>{e.event}</div>
          <div className="u-muted" style={{ fontSize: 11 }}>
            {e.url ? <a href={e.url} target="_blank" rel="noreferrer">{e.source}</a> : e.source}
            {e.sourceDate ? ` · source date ${formatIstDate(e.sourceDate)}` : ''} · read {formatIst(e.fetchedAt)}
          </div>
        </li>
      ))}
    </ol>
  )
}
