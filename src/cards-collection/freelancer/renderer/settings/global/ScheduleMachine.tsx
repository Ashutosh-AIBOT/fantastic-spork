import React, { useEffect, useState } from 'react'
import type { Rule } from '../../../../../shared/scraping'
import { ScheduleChip } from './ScheduleChip'

const when = (t: number): string => new Date(t).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })

/** The one schedule machine: the rule every website follows unless a group, a domain or the website has its own (set it here, or on a row below), and the next reads of everything that is on. */
export function ScheduleMachine({ rule, own, refreshKey, onSave }: { rule: Rule; own: boolean; refreshKey: unknown; onSave: (r: Rule | null) => Promise<void> }): React.JSX.Element {
  const [next, setNext] = useState<Array<{ id: string; name: string; at: number }>>([])
  useEffect(() => { window.api.websiteScrapers.upcoming(10).then((r) => { if (r.ok) setNext(r.value) }).catch(() => undefined) }, [refreshKey])
  return (
    <details className="powers-note" open data-testid="schedule-machine">
      <summary><b>⏱ Schedule machine</b> — every website that is on is read by this one machine</summary>
      <p className="powers-hint">Everything follows <ScheduleChip label="everything" rule={rule} from="default" own={own} onSave={onSave} /> unless a group, a domain or one website has its own rule (set it with the ⏱ on its row; the nearest rule wins). A website you switch on is read soon after, then on its schedule.</p>
      {next.length ? <ol data-testid="upcoming">{next.map((n) => <li key={n.id}><small>{when(n.at)} — {n.name}</small></li>)}</ol> : <p className="powers-empty">Nothing is scheduled: no website is switched on (or all reading is paused).</p>}
    </details>
  )
}
