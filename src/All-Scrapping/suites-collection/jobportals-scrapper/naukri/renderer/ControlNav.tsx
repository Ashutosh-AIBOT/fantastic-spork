import React from 'react'
import type { NaukriState } from '../../../../../shared/contracts/ipc/naukri-api'

export type Tab = 'overview' | 'profile' | 'searches' | 'schedule' | 'auto' | 'logs' | 'permissions'

/** The left rail: the options, each with a live counter, and a box saying how reading and applying work. */
export function ControlNav({ tab, onTab, st }: { tab: Tab; onTab: (t: Tab) => void; st: NaukriState | null }): React.JSX.Element {
  const s = st?.settings
  const items: Array<[Tab, string, string, string]> = [
    ['overview', '📊', 'Overview', String(st?.jobs.length ?? 0)],
    ['profile', '👤', 'Profile', 'resumes'],
    ['searches', '🔎', 'Searches', String(s?.searches.length ?? 0)],
    ['schedule', '⏱️', 'Schedule', s?.enabled ? `every ${s.everyMinutes >= 60 ? `${s.everyMinutes / 60} h` : `${s.everyMinutes} min`}` : 'off'],
    ['auto', '🤖', 'Auto apply', s?.autoApply ? 'on' : 'off'],
    ['logs', '🕷️', 'Logs', String(st?.runs.length ?? 0)],
    ['permissions', '🛡️', 'Permissions', s?.applyEnabled ? 'apply on' : 'apply off']
  ]
  return (
    <aside className="nk-ctl-nav" aria-label="Control options">
      <div className="nk-ctl-label">Control options</div>
      <div role="tablist" className="nk-ctl-tabs">
        {items.map(([id, icon, label, count]) => (
          <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => onTab(id)}>
            <span>{icon} {label}</span><em>{count}</em>
          </button>
        ))}
      </div>
      <div className="nk-ctl-box">
        <div className="nk-ctl-label">How it works</div>
        <p><b>Reading</b> uses your signed-in Naukri tab, one page at a time, and stops at any check.</p>
        <p><b>Applying</b> is assisted: you approve each job. It is {s?.applyEnabled ? 'on' : 'off'} now.</p>
      </div>
    </aside>
  )
}
