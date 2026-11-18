import React, { useState } from 'react'
import { LogsTab } from './LogsTab'
import { PermissionsTab } from './PermissionsTab'
import { ScheduleTab } from './ScheduleTab'
import { SearchesTab } from './SearchesTab'
import { useNaukri } from './use-naukri'

const TABS = [['schedule', 'Schedule'], ['searches', 'Searches'], ['logs', 'Logs'], ['permissions', 'Permissions']] as const
type Tab = (typeof TABS)[number][0]

/** Naukri control, like the Slack control: Schedule, Searches, Logs (what was scraped, run by run) and Permissions. */
export function NaukriControlPanel(): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('schedule')
  const { state, error, busy, runNow, save } = useNaukri()
  return (
    <section className="nk-page" aria-label="Naukri control" data-testid="naukri-control-panel">
      <div role="tablist" className="nk-tabs">
        {TABS.map(([id, label]) => <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      {error ? <p role="alert" className="nk-error">{error}</p> : null}
      {!state ? <p className="nk-empty">Loading…</p> : tab === 'schedule' ? <ScheduleTab st={state} busy={busy} onSave={save} onRun={runNow} />
        : tab === 'searches' ? <SearchesTab s={state.settings} onSave={save} />
        : tab === 'logs' ? <LogsTab runs={state.runs} /> : <PermissionsTab s={state.settings} onSave={save} />}
    </section>
  )
}
