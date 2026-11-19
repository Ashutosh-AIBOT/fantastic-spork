import React, { useState } from 'react'
import type { PowerRow } from '../../../../shared/contracts/collections'
import { POWER_GROUPS, STATE_LABEL, STATE_TONE, type PowerGroupKey } from './powers-view'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { usePowers } from './use-powers'
import { useSuiteSlotUi } from '../../../../renderer/src/lib/suite-slots'

function Row({ row, saving, onToggle }: { row: PowerRow; saving: boolean; onToggle: (on: boolean) => void }): React.JSX.Element {
  const on = row.state !== 'not-added'
  return (
    <li className="powers-row" data-testid={`power-${row.id}`}>
      <span className="powers-icon" aria-hidden="true">{row.icon}</span>
      <span className="powers-name">
        <b>{row.name}</b>
        {row.reason ? <small className="powers-reason">{row.reason}</small> : null}
      </span>
      <span className={`powers-pill powers-pill--${STATE_TONE[row.state]}`}>{saving ? 'Saving…' : STATE_LABEL[row.state]}</span>
      <button type="button" role="switch" aria-checked={on} aria-label={`${row.name} power`} disabled={saving}
        className={`powers-switch${on ? ' is-on' : ''}`} onClick={() => onToggle(!on)} />
    </li>
  )
}

/** Add Power: switch on the controllers this card may use. A power that is off means Xomni cannot act on that site. */
export function AddPowerPage({ project }: { project: DashboardProject }): React.JSX.Element {
  const { view, loading, error, saving, reload, toggle } = usePowers(project.id)
  const [group, setGroup] = useState<PowerGroupKey>('full-control')
  const current = POWER_GROUPS.find((g) => g.key === group) ?? POWER_GROUPS[0]
  const inGroup = (key: string): PowerRow[] => (view?.powers ?? []).filter((p) => p.group === key)
  return (
    <section className="ws-settings-section powers-page" aria-label="Add Power">
      <header className="ws-settings-head">
        <h4>Add Power</h4>
        <p>Switch on what this card may control. With a power off, Xomni tells you it is not added and does nothing on that site.</p>
      </header>
      <div className="powers-layout">
        <nav className="powers-groups" aria-label="Power types">
          {POWER_GROUPS.map((g) => (
            <button key={g.key} type="button" className={`powers-group${g.key === group ? ' is-active' : ''}`} aria-current={g.key === group} onClick={() => setGroup(g.key)}>
              <span aria-hidden>{g.icon}</span><span className="powers-group-title">{g.title}</span>
              <span className="powers-count">{!g.ready ? 'soon' : view && inGroup(g.key).length > 0 ? `${inGroup(g.key).filter((p) => p.state !== 'not-added').length}/${inGroup(g.key).length}` : ''}</span>
            </button>
          ))}
        </nav>
        <div className="powers-body">
          <h5>{current.title}</h5>
          <p className="powers-hint">{current.hint}</p>
          {error ? (
            <div className="powers-error" role="alert">{error} <button type="button" onClick={reload}>Try again</button></div>
          ) : null}
          {!current.ready ? (
            <p className="powers-empty">Nothing here yet. Add a folder for it under <code>suites-collection</code> and list it in <code>registry.json</code>; it will appear on this page.</p>
          ) : group === 'website-scrapers' ? (
            <button type="button" data-testid="open-scrapers" onClick={() => useSuiteSlotUi.getState().show({ suiteId: 'jobEngine', slot: 'controlPage', projectId: project.id })}>Open scraper control page</button>
          ) : loading && !view ? (
            <p className="powers-empty" role="status">Loading powers…</p>
          ) : view ? (
            <>
              {!view.gated ? (
                <p className="powers-note">Powers mode is off for this card, so every site works as before. Your first change here turns it on and keeps the sites you already use switched on.</p>
              ) : view.powers.every((p) => p.state === 'not-added') ? (
                <p className="powers-note">No powers are on. Xomni will not act on any website until you add one.</p>
              ) : null}
              {inGroup(group).length === 0 ? <p className="powers-empty">No power in this section yet.</p> : null}
              <ul className="powers-list">
                {inGroup(group).map((p) => <Row key={p.id} row={p} saving={saving === p.id} onToggle={(on) => void toggle(p.id, on)} />)}
              </ul>
            </>
          ) : null}
        </div>
      </div>
    </section>
  )
}
