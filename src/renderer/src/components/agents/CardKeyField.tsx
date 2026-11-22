import React, { useState } from 'react'
import type { AgentCardInfo } from '../../../../shared/contracts/collections'

const LABEL: Record<AgentCardInfo['key'], string> = { tab: 'tab key', card: 'its own key', global: 'global key', none: 'no key' }
/** The NVIDIA NIM key of one card: the card's own key is used first, the global key when the card has none. Only the level is shown, never the key. */
export function CardKeyField({ card, onChanged }: { card: AgentCardInfo; onChanged: () => void }): React.JSX.Element {
  const [open, setOpen] = useState(false); const [key, setKey] = useState(''); const [busy, setBusy] = useState(false)
  const save = async (clear: boolean): Promise<void> => {
    setBusy(true)
    try { await window.api.dashboard.saveAiSettings(clear ? { projectId: card.id, useGlobal: true, apiKey: null } : { projectId: card.id, useGlobal: false, apiKey: key.trim() }); setKey(''); setOpen(false); onChanged() } finally { setBusy(false) }
  }
  return (
    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <small data-testid="key-level" style={{ color: card.key === 'none' ? '#fca5a5' : card.key === 'global' ? '#fde68a' : '#86efac' }}>● {LABEL[card.key]}</small>
      <button type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '2px 10px', fontSize: 12 }} onClick={() => setOpen((v) => !v)}>{open ? 'Close' : card.key === 'card' ? 'Change key' : 'Set card key'}</button>
      {open ? (
        <form onSubmit={(e) => { e.preventDefault(); if (key.trim()) void save(false) }} style={{ display: 'inline-flex', gap: 6 }}>
          <input aria-label={`NVIDIA NIM key of ${card.name}`} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="nvapi-…" style={{ padding: '3px 8px', borderRadius: 8, border: '1px solid rgba(255,255,255,.18)', background: 'rgba(0,0,0,.3)', color: 'inherit' }} />
          <button type="submit" className="cosmic-btn-primary" disabled={busy || !key.trim()} style={{ width: 'auto', padding: '2px 12px', fontSize: 12 }}>Save</button>
          {card.key === 'card' ? <button type="button" className="cosmic-btn-secondary" disabled={busy} style={{ width: 'auto', padding: '2px 10px', fontSize: 12 }} onClick={() => void save(true)}>Use the global key</button> : null}
        </form>
      ) : null}
    </span>
  )
}
