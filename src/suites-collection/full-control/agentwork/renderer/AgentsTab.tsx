import React, { useState } from 'react'
import { useAgentWorkStore, type ProjectSlice } from './agentwork-store'

export function AgentsTab({ projectId, slice }: { projectId: string; slice: ProjectSlice }): React.JSX.Element {
  const createAgent = useAgentWorkStore((s) => s.createAgent)
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [purpose, setPurpose] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const ready = slice.portal === 'ready'

  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setBusy(true)
    const failure = await createAgent(projectId, { name, role, systemPrompt: purpose || undefined })
    setBusy(false)
    setError(failure ? failure.message : null)
    if (!failure) {
      setName('')
      setRole('')
      setPurpose('')
    }
  }

  return (
    <div className="aw-tab" data-testid="aw-agents">
      {slice.agentsError && <p className="aw-error">{slice.agentsError}</p>}
      {!slice.agentsError && !slice.agentsLoaded && (
        <p className="aw-empty">{ready ? 'Loading agents…' : 'Agents load once AgentWork is connected.'}</p>
      )}
      {slice.agentsLoaded && slice.agents.length === 0 && <p className="aw-empty">AgentWork returned no agents.</p>}
      <ul className="aw-list">
        {slice.agents.map((a) => (
          <li key={a.id} className="aw-row">
            <span className={`aw-dot aw-dot-${a.online ? 'on' : 'off'}`} aria-hidden="true" />
            <div>
              <strong>{a.label}</strong>
              <div className="aw-sub">{a.purpose}</div>
            </div>
            <span className="aw-chip">{a.presence}</span>
          </li>
        ))}
      </ul>
      <form className="aw-form" onSubmit={(e) => void submit(e)} aria-label="Create agent">
        <h4>Create agent</h4>
        <input placeholder="Name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        <input placeholder="Role (for example reviewer)" value={role} onChange={(e) => setRole(e.target.value)} />
        <textarea placeholder="What should it do? (optional)" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
        <button type="submit" className="aw-btn aw-btn-primary" disabled={!ready || busy || !name.trim()}>
          {busy ? 'Creating…' : 'Create agent'}
        </button>
        {error && <p className="aw-error">{error}</p>}
      </form>
    </div>
  )
}
