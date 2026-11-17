import React, { useState } from 'react'
import type { HubsCtx } from './use-hubs'

export function CreateHub({ c }: { c: HubsCtx }): React.JSX.Element {
  const [name, setName] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const byProfile = c.candidates.reduce<Record<string, typeof c.candidates>>((acc, x) => ((acc[x.profileName] ??= []).push(x), acc), {})
  return (
    <form className="hubs-create" onSubmit={(e) => { e.preventDefault(); void c.create(name, picked) }}>
      <h4>New hub</h4>
      <label>Name <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Launch week" aria-label="Hub name" /></label>
      <p className="powers-hint">Pick the cards that join. They keep their own agent, memory and logins; a hub gets nothing until you grant it.</p>
      {c.candidates.length === 0 ? <p className="powers-empty">This working space has no cards yet. Create a card first.</p> : null}
      {Object.entries(byProfile).map(([profile, list]) => (
        <fieldset key={profile}><legend>{profile}</legend>
          {list.map((x) => (
            <label key={x.cardId} className="hubs-check">
              <input type="checkbox" checked={picked.includes(x.cardId)} onChange={() => setPicked((p) => p.includes(x.cardId) ? p.filter((i) => i !== x.cardId) : [...p, x.cardId])} /> {x.cardName}
            </label>
          ))}
        </fieldset>
      ))}
      <div className="hubs-actions">
        <button type="submit" className="btn" disabled={c.busy || !name.trim()}>Create hub</button>
        <button type="button" className="btn ghost" onClick={() => c.setCreating(false)}>Cancel</button>
      </div>
    </form>
  )
}
