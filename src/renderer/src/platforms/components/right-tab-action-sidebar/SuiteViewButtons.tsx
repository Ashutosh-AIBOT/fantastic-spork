import React from 'react'
import { SUITE_RAIL } from '../../../layout/suite-extras'

type View = { id: string; label: string; icon: string; hint?: string; onClick: () => void }

/** The extra pages a suite offers (for example Naukri Jobs): one action button each, shown right after the tab information. */
export function SuiteViewButtons({ suiteId, views, actionBtnStyle }: { suiteId?: string; views?: View[]; actionBtnStyle: (bg: string, border: string) => React.CSSProperties }): React.JSX.Element | null {
  const Rail = suiteId ? SUITE_RAIL[suiteId] : undefined
  if (!views?.length && !Rail) return null
  return (
    <>
      {Rail ? <Rail /> : null}
      {(views ?? []).map((v) => (
        <button key={v.id} type="button" onClick={v.onClick} data-testid={`right-sidebar-view-${v.id}`} style={actionBtnStyle('color-mix(in srgb, var(--success) 16%, transparent)', 'color-mix(in srgb, var(--success) 40%, transparent)')}>
          <span style={{ fontSize: 20 }}>{v.icon}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 650, fontSize: 13, color: 'var(--success)' }}>{v.label}</div>
            {v.hint ? <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.3 }}>{v.hint}</div> : null}
          </div>
        </button>
      ))}
    </>
  )
}
