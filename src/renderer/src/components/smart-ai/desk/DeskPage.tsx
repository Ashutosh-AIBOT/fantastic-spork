import React, { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { personOfCard } from '../report/ReportGoalsPage'
import { localDay } from '../../../../../shared/report-centre'
import type { DeskItem, DeskKind, LearnResultView } from '../../../../../shared/desk'
import { DeskItemRow } from './DeskItemRow'

const COPY: Record<DeskKind, { title: string; sub: string; empty: string }> = {
  news: { title: 'Today news', sub: 'What the scrapers brought that touches your goals.', empty: 'Nothing kept for this day yet. The agent goes through the scrapers\' items at its learning times (Scraper Controller → Control).' },
  important: { title: 'Important info', sub: 'What matters for your field. Kept for all time, with the time it was added.', empty: 'Nothing important kept yet. An item is kept here only when it clearly matters for your goals.' },
  critical: { title: 'Critical learning', sub: 'Things that change how your agent should act: deadlines, scams, rule changes.', empty: 'Nothing critical so far.' }
}
const shift = (n: number): string => localDay(Date.now() - n * 86_400_000)
const PAGE = 25

/** Knowledge Desk → Today news / Important info / Critical learning. News is by day (today, yesterday, any day); the other two list everything, newest first. */
export function DeskPage({ kind }: { kind: DeskKind }): React.JSX.Element {
  const personId = personOfCard(useCurrentCard((s) => s.ctx.cardId)); const c = COPY[kind]
  const [day, setDay] = useState(shift(0)); const [days, setDays] = useState<string[]>([]); const [items, setItems] = useState<DeskItem[] | null>(null)
  const [last, setLast] = useState<LearnResultView | null>(null); const [page, setPage] = useState(1); const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null)
  const load = (): void => {
    void window.api?.collections?.deskList?.({ personId, kind, day: kind === 'news' ? day : undefined, limit: 500 }).then((r) => { if (r?.ok) { setItems(r.value.items); setLast(r.value.last); setError(null) } else if (r) setError(r.error) }).catch(() => undefined)
    if (kind === 'news') void window.api?.collections?.deskHistory?.(personId).then((r) => { if (r?.ok) setDays(r.value.map((d) => d.day)) }).catch(() => undefined)
  }
  useEffect(() => { setPage(1); load(); const t = setInterval(load, 60_000); return () => clearInterval(t) }, [personId, kind, day])
  const learn = async (): Promise<void> => { setBusy(true); const r = await window.api?.collections?.deskLearnNow?.(personId); setBusy(false); if (r && !r.ok) setError(r.error); load() }
  const shown = useMemo(() => (items ?? []).filter((i) => !text || `${i.title} ${i.summary} ${i.reason}`.toLowerCase().includes(text.toLowerCase())), [items, text])
  const pages = Math.max(1, Math.ceil(shown.length / PAGE)); const p = Math.min(page, pages); const older = days.filter((d) => d !== shift(0) && d !== shift(1))
  return (
    <div data-testid={`desk-${kind}`} className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title={c.title} subtitle={c.sub} actions={kind === 'news' ? <button type="button" className="cx-mode" disabled={busy} data-testid="desk-learn" onClick={() => void learn()}>{busy ? 'Learning…' : 'Learn now'}</button> : undefined} />
      {error ? <p role="alert" className="u-muted">{error}</p> : null}
      {kind === 'news' ? <>
        <p className="u-muted" data-testid="desk-last">{last ? (last.skipped ?? `Last learning ${new Date(last.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}: read ${last.read} items, kept ${last.kept} (${last.byKind.important} important, ${last.byKind.critical} critical, ${last.byKind.news} news).`) : 'The agent has not learned yet on this computer.'}</p>
        <div className="xs-bar" role="group" aria-label="Day"><button type="button" className={`cx-mode${day === shift(0) ? ' on' : ''}`} data-testid="desk-today" onClick={() => setDay(shift(0))}>Today</button><button type="button" className={`cx-mode${day === shift(1) ? ' on' : ''}`} data-testid="desk-yesterday" onClick={() => setDay(shift(1))}>Yesterday</button>
          <select aria-label="An older day" className="rc-select" data-testid="desk-older" value={older.includes(day) ? day : ''} onChange={(e) => e.target.value && setDay(e.target.value)}><option value="">Older days…</option>{older.map((d) => <option key={d} value={d}>{d}</option>)}</select></div>
      </> : null}
      <input type="search" aria-label="Search" placeholder="Search…" className="rc-select" data-testid="desk-text" value={text} onChange={(e) => setText(e.target.value)} />
      {items && shown.length === 0 ? <p className="u-muted" data-testid="desk-empty">{c.empty}</p> : null}
      <ol className="rc-list" data-testid="desk-list">{shown.slice((p - 1) * PAGE, p * PAGE).map((i) => <DeskItemRow key={i.id} i={i} showKind={kind === 'news'} />)}</ol>
      {pages > 1 ? <div className="xs-bar"><button type="button" className="cx-mode" disabled={p <= 1} data-testid="desk-prev" onClick={() => setPage(p - 1)}>← Previous</button><span>Page {p} of {pages}</span><button type="button" className="cx-mode" disabled={p >= pages} data-testid="desk-next" onClick={() => setPage(p + 1)}>Next →</button></div> : null}
    </div>
  )
}
