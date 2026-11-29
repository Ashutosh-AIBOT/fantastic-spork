import React from 'react'
import type { DeskItem } from '../../../../../shared/desk'

const KIND: Record<string, string> = { news: '📰 news', important: '⭐ important', critical: '🚨 critical' }
const when = (t: number): string => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
/** One kept item: title (link), the summary, why it was kept, where it came from, who added it and when. */
export function DeskItemRow({ i, showKind }: { i: DeskItem; showKind?: boolean }): React.JSX.Element {
  const web = /^https?:/.test(i.url)
  return (
    <li className="rc-desk" data-testid={`desk-item-${i.id}`}>
      <span className="rc-main">
        <b>{web ? <a href={i.url} target="_blank" rel="noreferrer">{i.title}</a> : i.title}</b>
        {i.summary ? <small className="u-muted">{i.summary}</small> : null}
        <small className="u-muted rc-why">Why kept: {i.reason}</small>
      </span>
      <small className="u-muted rc-side">{showKind ? `${KIND[i.kind]} · ` : ''}{i.source} · by {i.addedBy}<br />added {when(i.addedAt)}{i.publishedAt ? ` · published ${when(i.publishedAt)}` : ''}</small>
    </li>
  )
}
