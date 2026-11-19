import React, { useState } from 'react'
import { DEFAULT_AGENTWORK_URL } from '../../../../../shared/contracts/agentwork'
import type { ProjectSlice } from './agentwork-store'

export function ApiTab({ projectId, slice }: { projectId: string; slice: ProjectSlice }): React.JSX.Element {
  const [health, setHealth] = useState<string>('')
  const check = async (): Promise<void> => {
    setHealth('Checking…')
    const r = await window.api?.agentwork?.health({ projectId })
    if (!r) setHealth('The AgentWork bridge is not available in this window.')
    else setHealth(r.ok ? `Healthy, ${r.latencyMs} ms` : `Not healthy: ${r.message}`)
  }
  return (
    <div className="aw-tab" data-testid="aw-api">
      <dl className="aw-kv">
        <dt>Portal</dt>
        <dd>{DEFAULT_AGENTWORK_URL}</dd>
        <dt>Session</dt>
        <dd>{slice.portal}</dd>
        <dt>Login</dt>
        <dd>Shared with this profile&apos;s AgentWork tab (one sign-in)</dd>
        <dt>Last checked</dt>
        <dd>{slice.checkedAt ?? 'never'}</dd>
      </dl>
      <button type="button" className="aw-btn" onClick={() => void check()}>
        Check health
      </button>
      {health && <p data-testid="aw-health">{health}</p>}
    </div>
  )
}
