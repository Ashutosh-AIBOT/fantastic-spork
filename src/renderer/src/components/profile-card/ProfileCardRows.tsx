import React from 'react'
import { DEFAULT_LEVEL_TABS } from '../../../../shared/card-levels'
import { useSpecialCardUi } from '../../lib/special-card-ui'

/** Sidebar rows for the dedicated L10 Profile Card. */
export function ProfileCardRows(): React.JSX.Element {
  const activeTab = useSpecialCardUi((s) => s.activeTab)
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)

  return (
    <div data-testid="profile-card-rows" style={{ display: 'grid', gap: 4, padding: '8px 10px' }}>
      {DEFAULT_LEVEL_TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          data-testid={`profile-card-row-${t.id}`}
          className={`basic-project-tab-btn${activeTab === t.id ? ' is-active' : ''}`}
          onClick={() => (t.id === 'exit' ? closeSpecial() : setTab(t.id))}
        >
          <span style={{ fontSize: 13 }} aria-hidden>{t.icon}</span>
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.label}</span>
        </button>
      ))}
    </div>
  )
}
