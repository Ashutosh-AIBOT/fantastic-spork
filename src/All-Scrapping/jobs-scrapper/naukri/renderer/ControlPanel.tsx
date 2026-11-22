import React, { useState } from 'react'
import { AutoTab } from './AutoTab'
import { ControlHeader } from './ControlHeader'
import { ControlNav, type Tab } from './ControlNav'
import { LogsTab } from './LogsTab'
import { OverviewTab } from './OverviewTab'
import { PermissionsTab } from './PermissionsTab'
import { ProfileTab } from './ProfileTab'
import { ScheduleTab } from './ScheduleTab'
import { SearchesTab } from './SearchesTab'
import { useNaukri } from './use-naukri'

/** Naukri control, built like the Slack control: header with status and Run now, a left rail of options with counters, and the chosen page on the right. */
export function NaukriControlPanel({ projectName = '', onClose }: { projectName?: string; onClose?: () => void }): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('overview')
  const { state, error, busy, runNow, save } = useNaukri()
  return (
    <section className="nk-ctl" aria-label="Naukri control" data-testid="naukri-control-panel">
      <ControlHeader project={projectName} st={state} busy={busy} onRun={() => void runNow()} onClose={onClose} />
      <div className="nk-ctl-body">
        <ControlNav tab={tab} onTab={setTab} st={state} />
        <main className="nk-ctl-main">
          {error ? <p role="alert" className="nk-error">{error}</p> : null}
          {!state ? <p className="nk-empty">Loading…</p> : tab === 'overview' ? <OverviewTab st={state} />
            : tab === 'profile' ? <ProfileTab />
            : tab === 'auto' ? <AutoTab st={state} onSave={save} />
            : tab === 'schedule' ? <ScheduleTab st={state} busy={busy} onSave={save} onRun={runNow} />
            : tab === 'searches' ? <SearchesTab s={state.settings} onSave={save} />
            : tab === 'logs' ? <LogsTab runs={state.runs} /> : <PermissionsTab s={state.settings} onSave={save} />}
        </main>
      </div>
    </section>
  )
}
