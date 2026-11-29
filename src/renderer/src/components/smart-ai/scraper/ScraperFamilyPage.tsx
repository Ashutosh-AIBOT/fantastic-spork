import React from 'react'
import { PageHeader } from '../../common/PageHeader'
import { LayersIcon } from '../../common/ShellIcons'
import { FAMILIES, type FamilyId } from '../../../../../shared/scraper-control'
import { FamilyCard } from './FamilyCard'
import { JobPrefsForm } from './JobPrefsForm'
import { JobsReportPanel } from './JobsReportPanel'
import { useControl } from './use-control'

/** Scraper Controller → one family (Jobs scrapers, Company info, Events info, Leads, News): its switch and numbers; Jobs also has the person's job choices and the daily report. */
export function ScraperFamilyPage({ family }: { family: FamilyId }): React.JSX.Element {
  const { personId, view, set, error } = useControl()
  const f = view?.families.find((x) => x.id === family); const meta = FAMILIES.find((x) => x.id === family)!
  return (
    <div data-testid={`scraper-family-${family}`} className="u-text xs-page">
      <PageHeader icon={<LayersIcon size={20} />} title={meta.title} subtitle={meta.about} />
      {error ? <p role="alert" className="u-muted">{error}</p> : null}
      {f ? <FamilyCard f={f} onToggle={(on) => void set({ families: { [family]: on } })} /> : null}
      {family === 'jobs' && view ? <><JobPrefsForm prefs={view.control.jobs} onSave={(jobs) => void set({ jobs })} /><JobsReportPanel personId={personId} refreshKey={JSON.stringify(view.control.jobs)} /></> : null}
      {f && f.sites === 0 && family !== 'jobs' ? <p className="u-muted" data-testid="sc-none">The readers for {meta.title.toLowerCase()} are part of the app (World scrapers), but none of their sites has been read on this computer yet. Switch it on here and, when the scrapers of this family run, their items appear in the Knowledge Desk.</p> : null}
    </div>
  )
}
