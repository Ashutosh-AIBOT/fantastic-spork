import React, { useState } from 'react'
import { AgentsTab } from './AgentsTab'
import { ApiTab } from './ApiTab'
import { AuditsTab } from './AuditsTab'
import { LogsTab } from './LogsTab'
import { StatusBar } from './StatusBar'
import { useAgentWork } from './use-agentwork'

const TABS = [
  ['agents', 'Agents'],
  ['audits', 'Audits'],
  ['logs', 'Logs'],
  ['api', 'API']
] as const
type Tab = (typeof TABS)[number][0]

/** AgentWork control for one card: connection status, agents, audit runs, live events, API info. */
export function AgentWorkPanel({
  projectId,
  projectName
}: {
  projectId: string
  projectName: string
}): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('agents')
  const { slice, recheck } = useAgentWork(projectId)

  return (
    <section className="aw-panel" aria-label="AgentWork control" data-testid="agentwork-panel">
      <header className="aw-head">
        <h3>AgentWork</h3>
        <StatusBar projectId={projectId} slice={slice} onRecheck={() => void recheck()} />
      </header>
      <div role="tablist" className="aw-tabs">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            className={tab === id ? 'aw-tab-btn is-active' : 'aw-tab-btn'}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'agents' && <AgentsTab projectId={projectId} slice={slice} />}
      {tab === 'audits' && <AuditsTab projectId={projectId} projectName={projectName} slice={slice} />}
      {tab === 'logs' && <LogsTab slice={slice} />}
      {tab === 'api' && <ApiTab projectId={projectId} slice={slice} />}
    </section>
  )
}
