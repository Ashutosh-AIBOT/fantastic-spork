import React from 'react'
import type { NaukriSettings } from '../../../../../shared/contracts/ipc/naukri-api'

/** What the app may do on Naukri. Reading is always on; applying is off until switched on, one job at a time with the person's approval. */
export function PermissionsTab({ s, onSave }: { s: NaukriSettings; onSave: (p: Partial<NaukriSettings>) => Promise<void> }): React.JSX.Element {
  return (
    <div className="nk-tab nk-section" data-testid="naukri-permissions-tab"><h3>🛡️ What the app may do on Naukri</h3>
      <ul className="nk-perms">
        <li><b>Search jobs</b><span className="nk-on">on</span><small>Reads the newest jobs for your searches.</small></li>
        <li><b>Read jobs</b><span className="nk-on">on</span><small>Reads job pages and saves them on this computer.</small></li>
        <li><b>Apply to jobs</b><span className={s.applyEnabled ? 'nk-on' : 'nk-off'}>{s.applyEnabled ? 'on' : 'off'}</span><small>Prepares an application; you approve each one.</small></li>
      </ul>
      <label className="nk-switch"><input type="checkbox" checked={s.applyEnabled} onChange={(e) => void onSave({ applyEnabled: e.target.checked })} /> Allow applying (one job at a time, with my approval)</label>
      <label>Most applications per hour <select value={s.maxPerHour} onChange={(e) => void onSave({ maxPerHour: Number(e.target.value) })}>{[1, 2, 3, 5, 8, 10].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
      <label>Most applications per day <select value={s.dailyApplyCap} onChange={(e) => void onSave({ dailyApplyCap: Number(e.target.value) })}>{[5, 10, 15, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
      <p className="nk-note">Naukri's terms do not allow automation, so the app never applies on its own, never works around a check, and never stores your password.</p>
    </div>
  )
}
