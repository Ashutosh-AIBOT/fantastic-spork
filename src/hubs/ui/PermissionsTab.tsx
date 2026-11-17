import React from 'react'
import type { GrantLevel } from '../index'
import type { HubsCtx } from './use-hubs'

const LEVELS: Array<{ value: '' | GrantLevel; label: string }> = [
  { value: '', label: 'Nothing (default)' },
  { value: 'read', label: 'Read summaries' },
  { value: 'ask', label: 'Ask questions' },
  { value: 'act', label: 'Act on its behalf' }
]

export function PermissionsTab({ c, readOnly }: { c: HubsCtx; readOnly: boolean }): React.JSX.Element {
  const members = c.view!.members.filter((m) => m.present)
  return (
    <div>
      <p className="powers-hint">A card shares nothing with a hub by default. A higher level includes the lower ones. The hub never gets cookies, tokens or tabs; it can only ask the card's own agent.</p>
      {members.length === 0 ? <p className="powers-empty">No member cards to set permissions for.</p> : null}
      <ul className="powers-list">
        {members.map((m) => (
          <li key={m.cardId} className="hubs-member">
            <div><strong>{m.cardName}</strong><span className="powers-reason"> {m.profileName}</span></div>
            <select aria-label={`Permission for ${m.cardName}`} value={m.grant ?? ''} disabled={readOnly || c.busy}
              onChange={(e) => void c.setGrant(m.cardId, (e.target.value || null) as GrantLevel | null)}>
              {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </li>
        ))}
      </ul>
    </div>
  )
}
