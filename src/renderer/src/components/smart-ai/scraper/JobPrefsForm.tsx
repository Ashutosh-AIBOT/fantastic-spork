import React, { useEffect, useState } from 'react'
import { ROLE_GROUPS } from '../../../../../shared/job-roles'
import type { JobPrefs } from '../../../../../shared/scraper-control'

const list = (s: string): string[] => s.split(',').map((x) => x.trim()).filter(Boolean)
/** The person's own job choices: which roles (from roles-list.txt, by group), how many years, remote, places and words to skip. */
export function JobPrefsForm({ prefs, onSave }: { prefs: JobPrefs; onSave: (p: JobPrefs) => void }): React.JSX.Element {
  const [p, setP] = useState(prefs); const [skip, setSkip] = useState(prefs.skipWords.join(', ')); const [places, setPlaces] = useState(prefs.places.join(', '))
  useEffect(() => { setP(prefs); setSkip(prefs.skipWords.join(', ')); setPlaces(prefs.places.join(', ')) }, [JSON.stringify(prefs)])
  const has = (r: string): boolean => p.roles.includes(r)
  const toggle = (rs: readonly string[], on: boolean): void => setP({ ...p, roles: on ? [...new Set([...p.roles, ...rs])] : p.roles.filter((r) => !rs.includes(r)) })
  return (
    <section className="xs-sec" aria-label="Job preferences" data-testid="job-prefs">
      <h3>Your job choices</h3>
      <p className="u-muted">Only jobs that match these are shown on Best jobs. The others are hidden, not deleted, and the page says how many.</p>
      <div className="xs-bar">
        <label className="rc-check">Years of experience <input aria-label="Minimum years" type="number" min={0} max={40} className="rc-select rc-num" value={p.minYears} onChange={(e) => setP({ ...p, minYears: Number(e.target.value) })} /> to <input aria-label="Maximum years" type="number" min={0} max={40} className="rc-select rc-num" data-testid="jp-max" value={p.maxYears} onChange={(e) => setP({ ...p, maxYears: Number(e.target.value) })} /></label>
        <label className="rc-check"><input type="checkbox" checked={p.remoteOnly} data-testid="jp-remote" onChange={(e) => setP({ ...p, remoteOnly: e.target.checked })} /> Remote only</label>
      </div>
      <div className="xs-bar"><input aria-label="Places" placeholder="Places (comma separated), empty = anywhere" className="rc-select rc-grow" value={places} onChange={(e) => setPlaces(e.target.value)} /><input aria-label="Words to skip" placeholder="Words to skip (comma separated)" className="rc-select rc-grow" value={skip} onChange={(e) => setSkip(e.target.value)} /></div>
      {ROLE_GROUPS.map((g) => (
        <details key={g.id} className="rc-roles" open={g.id === 'g1'}>
          <summary><label className="rc-check"><input type="checkbox" aria-label={`All ${g.title}`} checked={g.roles.every(has)} onChange={(e) => toggle(g.roles, e.target.checked)} /> <b>{g.title}</b> <span className="u-muted">({g.roles.filter(has).length}/{g.roles.length})</span></label></summary>
          <div className="rc-role-list">{g.roles.map((r) => <label key={r} className="rc-check"><input type="checkbox" checked={has(r)} data-testid={`jp-role-${r}`} onChange={(e) => toggle([r], e.target.checked)} /> {r}</label>)}</div>
        </details>))}
      <div className="xs-bar"><button type="button" className="cx-mode on" data-testid="jp-save" onClick={() => onSave({ ...p, skipWords: list(skip), places: list(places) })}>Save my choices</button><span className="u-muted">{p.roles.length ? `${p.roles.length} roles chosen` : 'No role chosen: every role is shown'}</span></div>
    </section>
  )
}
