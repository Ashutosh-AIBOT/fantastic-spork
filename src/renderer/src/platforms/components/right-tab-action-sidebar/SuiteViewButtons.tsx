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
        <button key={v.id} type="button" onClick={v.onClick} data-testid={`right-sidebar-view-${v.id}`} style={actionBtnStyle('linear-gradient(135deg, rgba(34, 197, 94, 0.15) 0%, rgba(21, 128, 61, 0.2) 100%)', 'rgba(34, 197, 94, 0.4)')}>
          <span style={{ fontSize: 20 }}>{v.icon}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 650, fontSize: 13, color: '#4ade80' }}>{v.label}</div>
            {v.hint ? <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.3 }}>{v.hint}</div> : null}
          </div>
        </button>
      ))}
    </>
  )
}
