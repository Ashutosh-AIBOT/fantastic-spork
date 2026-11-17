import React from 'react'
import type { CompanyTree } from '../../../../../shared/company-tree'

export interface PickerTreeProps {
  tree: CompanyTree
  activeProfileId: string | null
  activeProjectId: string | null
  query: string
  onProfile: (profileId: string | null) => void
  onCard: (cardId: string) => void
}

/** The company's profiles with their cards in sections by type. */
export function PickerTree({ tree, activeProfileId, activeProjectId, query, onProfile, onCard }: PickerTreeProps): React.JSX.Element {
  return (
    <div className="company-picker-tree">
      {!query ? (
        <button type="button" role="menuitem" className={`cosmic-navbar-dropdown-item${!activeProfileId ? ' is-selected' : ''}`} onClick={() => onProfile(null)}>
          <span>▦ All profiles</span>{!activeProfileId ? <span className="cosmic-navbar-check">✓</span> : null}
        </button>
      ) : null}
      {tree.profiles.length === 0 ? <div className="cosmic-navbar-dropdown-empty">{query ? 'Nothing matches your search.' : 'No profiles in this company yet.'}</div> : null}
      {tree.profiles.map((p) => (
        <div key={p.id} className="company-picker-profile">
          <button type="button" role="menuitem" className={`cosmic-navbar-dropdown-item${activeProfileId === p.id ? ' is-selected' : ''}`} onClick={() => onProfile(p.id)}>
            <span>{p.readOnly ? '🔭' : '👤'} {p.name}{p.readOnly ? ' · read-only' : ''}</span>
            {activeProfileId === p.id ? <span className="cosmic-navbar-check">✓</span> : null}
          </button>
          {p.sections.map((s) => (
            <div key={s.typeId} className="company-picker-section">
              <div className="company-picker-section-title">{s.label} ({s.cards.length})</div>
              {s.cards.map((c) => (
                <button key={c.id} type="button" role="menuitem" className={`cosmic-navbar-dropdown-item company-picker-card${activeProjectId === c.id ? ' is-selected' : ''}`} onClick={() => onCard(c.id)}>
                  <span>▸ <strong>{c.name}</strong>{c.clientName ? <small> [{c.clientName}]</small> : null}</span>
                  {activeProjectId === c.id ? <span className="cosmic-navbar-check">✓</span> : null}
                </button>
              ))}
            </div>
          ))}
          {!p.readOnly && p.cardCount === 0 && !query ? <div className="company-picker-none">No cards yet</div> : null}
        </div>
      ))}
    </div>
  )
}
