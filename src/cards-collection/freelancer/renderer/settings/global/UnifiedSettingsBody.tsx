import React from 'react'
import { CardDefaultsTab } from './CardDefaultsTab'
import { BaseCardsSettingsPanel } from './BaseCardsSettingsPanel'
import { LogsObservabilityTab } from '../../LogsObservabilityTab'
import { ScrapeLogsTab } from '../../ScrapeLogsTab'
import { GlobalActivity } from '../../GlobalActivity'
import { GeneralTab } from './GeneralTab'
import { DashboardPrefsTab } from './DashboardPrefsTab'
import { AdvanceTab } from './AdvanceTab'
import { SidebarTab } from './SidebarTab'
import { MascotTab } from './MascotTab'
import { AiTab } from './AiTab'
import { AccountsTab } from './AccountsTab'
import { MaintenanceTab } from './MaintenanceTab'
import type { SettingsTabKey } from '../../global-settings-nav'

// Uses the 1.5 MB folder tree of every power, so it loads when its tab is first opened.
const DomainScrapersTab = React.lazy(() => import('./DomainScrapersTab').then((m) => ({ default: m.DomainScrapersTab })))
import type { useSettingsState } from './use-settings-state'

export function UnifiedSettingsBody({ activeTab, c }: { activeTab: SettingsTabKey; c: ReturnType<typeof useSettingsState> }): React.JSX.Element {
  return (
    <main style={{ flex: 1, overflowY: 'auto', padding: '24px 32px', background: 'var(--bg)' }}>
      {activeTab === 'general' && <GeneralTab c={c} />}
      {activeTab === 'dashboard' && <DashboardPrefsTab c={c} />}
      {activeTab === 'advance' && <AdvanceTab c={c} />}
      {activeTab === 'card-defaults' && <CardDefaultsTab c={c} />}
      {activeTab === 'base-cards' && <BaseCardsSettingsPanel />}
      {activeTab === 'domain-scrapers' && <React.Suspense fallback={null}><DomainScrapersTab /></React.Suspense>}
      {activeTab === 'sidebar' && <SidebarTab c={c} />}
      {activeTab === 'mascot' && <MascotTab c={c} />}
      {activeTab === 'ai' && <AiTab c={c} />}
      {activeTab === 'accounts' && <AccountsTab c={c} />}
      {activeTab === 'maintenance' && <MaintenanceTab c={c} />}
      {activeTab === 'logs' && <LogsObservabilityTab />}
      {activeTab === 'activity' && <GlobalActivity />}
      {activeTab === 'scrape-logs' && <ScrapeLogsTab />}
    </main>
  )
}
