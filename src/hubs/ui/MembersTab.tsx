import React from 'react'
import type { HubsCtx } from './use-hubs'

const PILL = { ok: 'ok', degraded: 'warn', error: 'bad', 'not-added': '' } as Record<string, string>

export function MembersTab({ c, readOnly }: { c: HubsCtx; readOnly: boolean }): React.JSX.Element {
  const v = c.view!
  const addable = c.candidates.filter((x) => !x.member)
  return (
    <div>
      {v.members.length === 0 ? <p className="powers-empty">No members yet. Add a card below.</p> : null}
      <ul className="powers-list">
        {v.members.map((m) => (
          <li key={m.cardId} className="hubs-member">
            <div><strong>{m.cardName}</strong><span className="powers-reason"> {m.present ? m.profileName : 'This card no longer exists. Remove it from the hub.'}</span></div>
            <div className="hubs-pills">
              {m.powers.length === 0 ? <span className="powers-pill">no powers</span> : m.powers.map((p) => <span key={p.id} className={`powers-pill powers-pill--${PILL[p.state] ?? ''}`}>{p.name}</span>)}
            </div>
            {readOnly ? null : <button type="button" className="btn ghost" disabled={c.busy} onClick={() => void c.removeMember(m.cardId)}>Remove</button>}
          </li>
        ))}
      </ul>
      {readOnly ? null : addable.length === 0 ? <p className="powers-hint">Every card of this working space is already a member.</p> : (
        <label className="hubs-add">Add a card <select value="" onChange={(e) => e.target.value && void c.addMember(e.target.value)} aria-label="Add a card">
          <option value="">Choose…</option>{addable.map((x) => <option key={x.cardId} value={x.cardId}>{x.cardName} · {x.profileName}</option>)}
        </select></label>
      )}
    </div>
  )
}
