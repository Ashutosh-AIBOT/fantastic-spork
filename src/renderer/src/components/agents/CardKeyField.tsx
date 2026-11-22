import React, { useState } from 'react'
import type { AgentCardInfo } from '../../../../shared/contracts/collections'
import { AgentStyles } from './AgentStyles'

const LABEL: Record<AgentCardInfo['key'], string> = { tab: 'tab key', card: 'its own key', global: 'global key', none: 'no key' }
/** The NVIDIA NIM key of one card: the card's own key is used first, the global key when the card has none. Only the level is shown, never the key. */
export function CardKeyField({ card, onChanged }: { card: AgentCardInfo; onChanged: () => void }): React.JSX.Element {
  const [open, setOpen] = useState(false); const [key, setKey] = useState(''); const [busy, setBusy] = useState(false)
  const save = async (clear: boolean): Promise<void> => {
    setBusy(true)
    try { await window.api.dashboard.saveAiSettings(clear ? { projectId: card.id, useGlobal: true, apiKey: null } : { projectId: card.id, useGlobal: false, apiKey: key.trim() }); setKey(''); setOpen(false); onChanged() } finally { setBusy(false) }
  }
  return (
    <span className="pa-root" style={{ display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <AgentStyles />
      <span className={`pa-chip ${card.key}`} data-testid="key-level">{LABEL[card.key]}</span>
      <button type="button" className="pa-btn" onClick={() => setOpen((v) => !v)}>{open ? 'Close' : card.key === 'card' ? 'Change key' : 'Set card key'}</button>
      {open ? (
        <form onSubmit={(e) => { e.preventDefault(); if (key.trim()) void save(false) }} style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
          <input aria-label={`NVIDIA NIM key of ${card.name}`} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="nvapi-…" className="pa-search" style={{ width: 190, margin: 0, padding: '5px 10px' }} />
          <button type="submit" className="pa-btn primary" disabled={busy || !key.trim()}>Save</button>
          {card.key === 'card' ? <button type="button" className="pa-btn" disabled={busy} onClick={() => void save(true)}>Use the global key</button> : null}
        </form>
      ) : null}
    </span>
  )
}
