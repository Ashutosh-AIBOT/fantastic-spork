import React from 'react'
import { labelsOf, type InfoPage, type InfoScope } from '../../../../../shared/cosmos-info'
import { useCosmosInfo } from '../../../lib/cosmos-info'

/**
 * The Information section at the top of a dropdown: two buttons (About and Health) that open full-screen pages about what was chosen in the dropdown before
 * (the universe, a galaxy, a spiral arm, a star system or a planet). The open one is ticked. `level` is this dropdown's place in the bar.
 */
export function InfoSection({ scope, level, close }: { scope: InfoScope; level: number; close: () => void }): React.JSX.Element {
  const { scope: openScope, page: openPage } = useCosmosInfo()
  return (
    <div className="cosmos-info-section" data-testid={`cosmos-info-section-${scope}`}>
      <div className="cosmic-navbar-dropdown-header">Information</div>
      {(['about', 'health'] as const).map((page: InfoPage) => {
        const labels = labelsOf(scope, page)
        const on = openPage === page && openScope === scope
        return (
          <button key={page} type="button" role="menuitemradio" aria-checked={on} className={`cosmic-navbar-dropdown-item${on ? ' is-selected' : ''}`} data-testid={`cosmos-info-${scope}-${page}`} onClick={() => { close(); useCosmosInfo.getState().open(scope, page, level) }}>
            <span>{labels.icon} {labels.menu}</span>{on ? <span className="cosmic-navbar-check">✓</span> : null}
          </button>
        )
      })}
    </div>
  )
}

/** What a dropdown's button shows while a page of its own scope is open (its short name and icon), or null. */
export function useInfoShown(scope: InfoScope | null): { icon: string; short: string } | null {
  const { scope: openScope, page } = useCosmosInfo()
  return page && scope && openScope === scope ? labelsOf(scope, page) : null
}
