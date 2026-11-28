import React from 'react'
import { formatIst, formatIstDate } from '../../../../shared/ist-time'
import type { TimelineEntry } from '../../../../shared/research'

/** A dated list: when it happened, what, the source and its link, the date the source gives, and when it was read (times in IST). */
export function Timeline({ entries }: { entries: TimelineEntry[] }): React.JSX.Element {
  return (
    <ol data-testid="timeline" className="s-d333a939">
      {entries.map((e, i) => (
        <li key={i} className="u-dyn-bl s-c2ed4a71">
          <div className="u-accent s-5db75d4d">{e.dateLabel}</div>
          <div>{e.event}</div>
          <div className="u-muted s-a1145300">
            {e.url ? <a href={e.url} target="_blank" rel="noreferrer">{e.source}</a> : e.source}
            {e.sourceDate ? ` · source date ${formatIstDate(e.sourceDate)}` : ''} · read {formatIst(e.fetchedAt)}
          </div>
        </li>
      ))}
    </ol>
  )
}
