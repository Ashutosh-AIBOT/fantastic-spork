import React from 'react'
import { SlotPage, type SuiteSlotPageProps } from '../../../../../components/kit'
import { JobNumbers } from './JobNumbers'
import { SiteDetail } from './SiteDetail'
import { SiteRow } from './SiteRow'
import { useScrapers } from './use-scrapers'

const head: React.CSSProperties = { textAlign: 'left', padding: '8px 12px', fontSize: 11, opacity: 0.6, textTransform: 'uppercase' }

/** The scraper control page: every site, its health and last run, run now, run log and latest items. Read-only toward the websites. */
export function ScrapersPage(_props: SuiteSlotPageProps): React.JSX.Element {
  const s = useScrapers()
  const selected = s.rows.find((r) => r.id === s.open)
  return (
    <SlotPage title="Website Scrapers" intro="Each site has its own scraper. They only read public data, respect robots.txt and rate limits, and run 2–5 times a day. Use Run now to fetch a site yourself.">
      {s.error ? <p role="alert" className="slot-empty">{s.error}</p> : null}
      <JobNumbers rows={s.rows} />
      <p><button type="button" onClick={() => void s.runAll()}>Run all now</button></p>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['Site', 'Health', 'Last run', 'Next run', 'Items', ''].map((h) => <th key={h} style={head}>{h}</th>)}</tr></thead>
        <tbody>
          {s.rows.map((r) => (
            <SiteRow key={r.id} row={r} busy={s.busy.has(r.id)} selected={r.id === s.open} onSelect={() => s.setOpen(r.id === s.open ? null : r.id)}
              onRun={() => void s.run(r.id)} onToggle={(on) => void s.toggle(r.id, on)} />
          ))}
        </tbody>
      </table>
      {selected ? <SiteDetail name={selected.name} runs={s.runs} items={s.items} /> : <p className="slot-empty">Select a site to see its run log and latest items.</p>}
    </SlotPage>
  )
}
