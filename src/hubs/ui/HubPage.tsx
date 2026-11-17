import React from 'react'
import { ActivityTab } from './ActivityTab'
import { AgentTab } from './AgentTab'
import { MembersTab } from './MembersTab'
import { PermissionsTab } from './PermissionsTab'
import { TasksTab } from './TasksTab'
import type { HubTab, HubsCtx } from './use-hubs'

const TABS: Array<[HubTab, string]> = [['members', 'Members'], ['agent', 'Hub agent'], ['tasks', 'Shared tasks'], ['permissions', 'Permissions'], ['activity', 'Activity']]

export function HubPage({ c, readOnly }: { c: HubsCtx; readOnly: boolean }): React.JSX.Element {
  if (!c.view) return <p className="powers-hint">Loading hub…</p>
  return (
    <section className="hubs-page">
      <header><h4>{c.view.hub.name}</h4>
        {readOnly ? null : <button type="button" className="btn ghost" disabled={c.busy} onClick={() => void c.remove()}>Delete hub</button>}
      </header>
      <div role="tablist" className="hubs-tabs">
        {TABS.map(([key, label]) => <button key={key} role="tab" aria-selected={c.tab === key} type="button" className={`powers-group${c.tab === key ? ' is-active' : ''}`} onClick={() => c.setTab(key)}>{label}</button>)}
      </div>
      {c.tab === 'members' ? <MembersTab c={c} readOnly={readOnly} /> : null}
      {c.tab === 'agent' ? <AgentTab /> : null}
      {c.tab === 'tasks' ? <TasksTab c={c} /> : null}
      {c.tab === 'permissions' ? <PermissionsTab c={c} readOnly={readOnly} /> : null}
      {c.tab === 'activity' ? <ActivityTab c={c} /> : null}
    </section>
  )
}
