import React from 'react'

export interface InfoItem { id: string; icon: string; label: string; onClick: () => void }

/** The Information section at the top of a dropdown (like the planet dropdowns): two buttons that open full-screen pages about what the dropdown is for. The list follows below. */
export function InfoButtons({ scope, items }: { scope: string; items: readonly InfoItem[] }): React.JSX.Element {
  return (
    <div className="cosmos-info-section" data-testid={`info-section-${scope}`}>
      <div className="cosmic-navbar-dropdown-header">Information</div>
      {items.map((i) => (
        <button key={i.id} type="button" role="menuitem" className="cosmic-navbar-dropdown-item" data-testid={`info-${scope}-${i.id}`} onClick={i.onClick}>
          <span>{i.icon} {i.label}</span>
        </button>
      ))}
    </div>
  )
}
