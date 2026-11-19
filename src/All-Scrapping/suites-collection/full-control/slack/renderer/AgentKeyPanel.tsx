import React, { useState } from 'react'
import { useAgentKeys } from './use-agent-keys'

export interface AgentKeyPanelProps {
  projectId: string
  tabId: string
  tabLabel: string
}

/** Agent API key page: which key this tab's agent uses, and an optional key just for this tab. */
export function AgentKeyPanel({ projectId, tabId, tabLabel }: AgentKeyPanelProps): React.JSX.Element {
  const { overview, loading, error, saving, setTabKey } = useAgentKeys(projectId, tabId)
  const [draft, setDraft] = useState('')
  const [saved, setSaved] = useState(false)
  const hasTabKey = Boolean(overview?.levels[0].mask)

  const save = async (): Promise<void> => {
    setSaved(false)
    if (await setTabKey(draft)) { setDraft(''); setSaved(true) }
  }
  const remove = async (): Promise<void> => {
    setSaved(false)
    await setTabKey(null)
  }

  return (
    <section className="agent-key-panel" aria-label="Agent API key">
      <h4>Agent API key</h4>
      <p className="agent-key-hint">The agent for <b>{tabLabel}</b> uses the first key that is set: this tab, then this project card, then the global key.</p>
      {loading && !overview ? <p role="status">Loading keys…</p> : null}
      {error ? <p role="alert" className="agent-key-error">{error}</p> : null}
      {overview ? (
        <>
          <p className="agent-key-inuse" data-testid="key-in-use">In use: <b>{overview.inUseLabel}</b></p>
          <ol className="agent-key-levels">
            {overview.levels.map((l) => (
              <li key={l.level} data-testid={`key-level-${l.level}`} className={overview.inUse === l.level ? 'is-active' : undefined}>
                <span>{l.title}</span>
                <code>{l.mask ?? 'not set'}</code>
              </li>
            ))}
          </ol>
          <label htmlFor={`agent-key-input-${tabId}`}>Key for this tab only</label>
          <div className="agent-key-form">
            <input id={`agent-key-input-${tabId}`} type="password" autoComplete="off" spellCheck={false} placeholder="Paste a key"
              value={draft} onChange={(e) => { setDraft(e.target.value); setSaved(false) }} disabled={saving} />
            <button type="button" onClick={() => void save()} disabled={saving || draft.trim() === ''}>{saving ? 'Saving…' : 'Save key'}</button>
            {hasTabKey ? <button type="button" onClick={() => void remove()} disabled={saving}>Remove tab key</button> : null}
          </div>
          {saved ? <p role="status" className="agent-key-saved">Saved. This tab now uses its own key.</p> : null}
        </>
      ) : null}
    </section>
  )
}
