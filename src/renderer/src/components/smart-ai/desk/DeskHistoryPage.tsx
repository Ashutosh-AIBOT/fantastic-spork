import React, { useEffect, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { personOfCard } from '../report/ReportGoalsPage'
import type { DeskItem, DeskKind } from '../../../../../shared/desk'
import { DeskItemRow } from './DeskItemRow'

/** Knowledge Desk → History: every day, what was added to this profile that day (from which scraper or agent, and why). */
export function DeskHistoryPage(): React.JSX.Element {
  const personId = personOfCard(useCurrentCard((s) => s.ctx.cardId))
  const [days, setDays] = useState<Array<{ day: string; counts: Record<DeskKind, number> }> | null>(null); const [open, setOpen] = useState<string | null>(null); const [items, setItems] = useState<DeskItem[]>([])
  useEffect(() => { let live = true; void window.api?.collections?.deskHistory?.(personId).then((r) => { if (live && r?.ok) setDays(r.value) }).catch(() => undefined); return () => { live = false } }, [personId])
  useEffect(() => { if (!open) return; let live = true; void window.api?.collections?.deskList?.({ personId, day: open, limit: 500 }).then((r) => { if (live && r?.ok) setItems(r.value.items) }).catch(() => undefined); return () => { live = false } }, [personId, open])
  return (
    <div data-testid="desk-history" className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title="History" subtitle="Day by day: what was added to this profile, from which scraper or agent." />
      {days && days.length === 0 ? <p className="u-muted" data-testid="dh-empty">Nothing has been kept yet.</p> : null}
      <ul className="rc-list">{days?.map((d) => (
        <li key={d.day} className="xs-sec" data-testid={`dh-${d.day}`}>
          <button type="button" className="cx-mode" aria-expanded={open === d.day} onClick={() => setOpen(open === d.day ? null : d.day)}>{d.day}</button>
          <small className="u-muted"> {d.counts.important} important · {d.counts.critical} critical · {d.counts.news} news</small>
          {open === d.day ? <ol className="rc-list" data-testid="dh-items">{items.map((i) => <DeskItemRow key={i.id} i={i} showKind />)}</ol> : null}
        </li>))}</ul>
    </div>
  )
}
