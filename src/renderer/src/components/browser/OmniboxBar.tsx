import React from 'react'
import { useNavMode } from '../../lib/nav-mode'
import { useCardsMode } from '../../lib/cards-mode'
import { useOmniboxBar } from './omnibox-bar/useOmniboxBar'
import { OmniboxBarCosmicTabStrip1 } from './omnibox-bar/OmniboxBarCosmicTabStrip1'
import { OmniboxBarCosmicNavRow2 } from './omnibox-bar/OmniboxBarCosmicNavRow2'
import { OmniboxBarCosmicBookmarksBar3 } from './omnibox-bar/OmniboxBarCosmicBookmarksBar3'
export * from './omnibox-bar/parts'
import type { OmniboxBarProps } from './omnibox-bar/parts'
export type { OmniboxBarProps }

export const OmniboxBar: React.FC<OmniboxBarProps> = (props) => {
  const c = useOmniboxBar(props)
  const home = useNavMode((s) => s.mode) === 'home'
  const hubMode = useCardsMode((s) => s.mode) === 'hub'
  return (
    <header className="cosmic-topbar" aria-label="Browser navigation and tabs">
      {/* Row 1: Chrome Tab Strip (Card Workspaces + Standard Browser Tabs + Card Settings + New Tab) */}
      <OmniboxBarCosmicTabStrip1 c={c} />

      {/* Row 2: Omnibox Navigation Row (Back/Forward/Reload + URL Bar + Actions + Profile Avatar) */}
      <OmniboxBarCosmicNavRow2 c={c} />

      {/* Row 3: Bookmarks Bar */}
      {!home && !hubMode && <OmniboxBarCosmicBookmarksBar3 c={c} />}
    </header>
  )
}
