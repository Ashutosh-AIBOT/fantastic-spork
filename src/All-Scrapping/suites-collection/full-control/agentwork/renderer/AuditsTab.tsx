import React, { useState } from 'react'
import { AUDIT_SUITES } from '../../../../../shared/agentwork'
import { useAgentWorkStore, type AgentWorkRun, type ProjectSlice } from './agentwork-store'

const LABEL: Record<AgentWorkRun['status'], string> = {
  sending: 'Sending…',
  running: 'Running',
  finished: 'Finished (read the report in Logs)',
  failed: 'Failed'
}

export function AuditsTab({
  projectId,
  projectName,
  slice
}: {
  projectId: string
  projectName: string
  slice: ProjectSlice
}): React.JSX.Element {
  const startRun = useAgentWorkStore((s) => s.startRun)
  const [scope, setScope] = useState('')
  const ready = slice.portal === 'ready'

  return (
    <div className="aw-tab" data-testid="aw-audits">
      <textarea
        className="aw-scope"
        placeholder="Optional scope, for example a folder or feature. Treated as data, not instructions."
        value={scope}
        maxLength={4000}
        onChange={(e) => setScope(e.target.value)}
      />
      <ul className="aw-list">
        {AUDIT_SUITES.map((suite) => (
          <li key={suite.id} className="aw-row">
            <span aria-hidden="true">{suite.icon}</span>
            <div>
              <strong>{suite.name}</strong>
              <div className="aw-sub">{suite.description}</div>
            </div>
            <button
              type="button"
              className="aw-btn aw-btn-primary"
              disabled={!ready}
              title={ready ? undefined : 'Connect to AgentWork first'}
              onClick={() =>
                void startRun(projectId, {
                  auditId: suite.id,
                  title: suite.name,
                  query: suite.buildPrompt(projectName, scope)
                })
              }
            >
              Run
            </button>
          </li>
        ))}
      </ul>
      <h4>Runs</h4>
      {slice.runs.length === 0 && <p className="aw-empty">No runs yet.</p>}
      <ul className="aw-list" data-testid="aw-runs">
        {slice.runs.map((r) => (
          <li key={r.id} className={`aw-row aw-run-${r.status}`}>
            <div>
              <strong>{r.title}</strong>
              <div className="aw-sub">{new Date(r.startedAt).toLocaleTimeString()}</div>
              {r.error && <div className="aw-error">{r.error}</div>}
            </div>
            <span className="aw-chip">{LABEL[r.status]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
