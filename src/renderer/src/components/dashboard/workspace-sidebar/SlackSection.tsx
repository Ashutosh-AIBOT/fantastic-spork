import { GlobalAccountsGroup } from './GlobalAccountsGroup'
import { ConnectorGroup } from './ConnectorGroup'
import type React from 'react'
import { NAV_CONNECTORS } from '../workspace-nav'

import type { SidebarData } from './use-workspace-sidebar-data'
import type { NavSection } from '../workspace-nav'

export function SlackSection({ d }: { d: SidebarData; section: NavSection }): React.JSX.Element {
  const { layout, isMinimal } = d
  return (
    <>
      {
          <>
            {/* SECTION 1: GLOBAL ACCOUNTS */}
            <GlobalAccountsGroup d={d} />

    
            {/* SECTION 2 & 3: MY ACCOUNTS & CLIENT ACCOUNTS (Platforms like Discord, Upwork, Teams appear inside these if added) */}
            {NAV_CONNECTORS.filter((c) => {
              if (isMinimal) {
                return c.key === 'team'
              }
              // Only show top-level My Accounts ('team') and Client Accounts ('client')
              if (c.key !== 'team' && c.key !== 'client') return false
              const hiddenSub = layout.custom.hiddenItems?.['slack'] ?? []
              if (c.key === 'team' && hiddenSub.includes('our_slack')) return false
              if (c.key === 'client' && hiddenSub.includes('client_slack')) return false
              return true
            }).map((connector) => {
              return <ConnectorGroup key={connector.key} d={d} connector={connector} />
            })}
          </>
      }
    </>
  )
}
