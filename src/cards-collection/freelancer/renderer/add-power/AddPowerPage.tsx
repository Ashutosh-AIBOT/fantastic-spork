import React, { useState } from 'react'
import type { PowerRow as Row } from '../../../../shared/contracts/collections'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { useSuiteSlotUi } from '../../../../renderer/src/lib/suite-slots'
import { DomainsBody } from './DomainsBody'
import { LeadersBody } from './LeadersBody'
import { PowerRow } from './PowerRow'
import { PowerSidebar } from './PowerSidebar'
import { POWER_GROUPS } from './powers-view'
import { usePowers } from './use-powers'

/** Add Power: switch on what this card may use, in three major sections (suites collection, domains scrapper, world leaders). A power that is off means Xomni cannot act on that site. */
export function AddPowerPage({ project }: { project: DashboardProject }): React.JSX.Element {
  const { view, loading, error, saving, reload, toggle } = usePowers(project.id)
  const [group, setGroup] = useState('full-control')
  const current = POWER_GROUPS.find((g) => g.key === group) ?? POWER_GROUPS[0]
  const inGroup = (key: string): Row[] => (view?.powers ?? []).filter((p) => p.group === key)
  const suites = (view?.powers ?? []).filter((p) => p.group !== 'domains' && p.group !== 'world-leaders')
  const onToggle = (id: string, on: boolean): void => void toggle(id, on)
  return (
    <section className="ws-settings-section powers-page" aria-label="Add Power">
      <header className="ws-settings-head">
        <h4>Add Power</h4>
        <p>Switch on what this card may use. With a power off, Xomni tells you it is not added and does nothing on that site.</p>
      </header>
      <div className="powers-layout">
        <PowerSidebar rows={view?.powers ?? null} group={group} onGroup={setGroup} />
        <div className="powers-body">
          <h5>{current.title}</h5>
          <p className="powers-hint">{current.hint}</p>
          {error ? <div className="powers-error" role="alert">{error} <button type="button" onClick={reload}>Try again</button></div> : null}
          {!current.ready ? (
            <p className="powers-empty">Nothing here yet. Add a folder for it under <code>All-Scrapping/suites-collection</code> and list it in <code>registry.json</code>; it will appear on this page.</p>
          ) : group === 'website-scrapers' ? (
            <button type="button" data-testid="open-scrapers" onClick={() => useSuiteSlotUi.getState().show({ suiteId: 'jobEngine', slot: 'controlPage', projectId: project.id })}>Open scraper control page</button>
          ) : loading && !view ? (
            <p className="powers-empty" role="status">Loading powers…</p>
          ) : view ? (
            <>
              {!view.gated ? <p className="powers-note">Powers mode is off for this card, so every site works as before. Your first change here turns it on and keeps the sites you already use switched on.</p>
                : suites.every((p) => p.state === 'not-added') ? <p className="powers-note">No powers are on. Xomni will not act on any website until you add one.</p> : null}
              {group === 'domains' ? <DomainsBody rows={inGroup('domains')} saving={saving} onToggle={onToggle} />
                : group === 'world-leaders' ? <LeadersBody rows={inGroup('world-leaders')} saving={saving} onToggle={onToggle} />
                : (<>
                  {inGroup(group).length === 0 ? <p className="powers-empty">No power in this section yet.</p> : null}
                  <ul className="powers-list">{inGroup(group).map((p) => <PowerRow key={p.id} row={p} saving={saving === p.id} onToggle={(on) => onToggle(p.id, on)} />)}</ul>
                </>)}
            </>
          ) : null}
        </div>
      </div>
    </section>
  )
}
