import React from 'react'
import { SUITE_RAIL } from '../../../layout/suite-extras'

type View = { id: string; label: string; icon: string; hint?: string; onClick: () => void }

/** The extra pages a suite offers (for example Naukri Jobs): one action button each, shown right after the tab information. */
export function SuiteViewButtons({ suiteId, views }: { suiteId?: string; views?: View[] }): React.JSX.Element | null {
  const Rail = suiteId ? SUITE_RAIL[suiteId] : undefined
  if (!views?.length && !Rail) return null
  return (
    <>
      {Rail ? <Rail /> : null}
      {(views ?? []).map((v) => (
        <button key={v.id} type="button" onClick={v.onClick} data-testid={`right-sidebar-view-${v.id}`} className="rt-action-btn is-ok-strong">
          <span className="s-b39dc149">{v.icon}</span>
          <div className="s-8b4ab7f0">
            <div className="u-ok s-e02ab8de">{v.label}</div>
            {v.hint ? <div className="u-muted s-fdd6e934">{v.hint}</div> : null}
          </div>
        </button>
      ))}
    </>
  )
}
