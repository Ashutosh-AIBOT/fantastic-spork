// What the core hands to a suite's control page: the store actions it calls and the two screens it embeds. The suite imports nothing from the core.
import type { ComponentType } from 'react'
import type { DashboardUpdateSourcePayload, DashboardUpdateSourceResult } from '../../shared/dashboard-contract'
import type { AppId } from '../../shared/types'

/** The dashboard store actions a control page uses. */
export interface ControlStoreActions {
  syncNow: (projectId?: string) => Promise<void>
  updateSource: (payload: DashboardUpdateSourcePayload) => Promise<DashboardUpdateSourceResult>
  loadSnapshot: () => Promise<void>
}

/** Props of the scrape log list the core injects. */
export interface ControlLogsProps {
  projectId?: string
  projectName?: string
  sourceId?: string
  platform?: AppId | 'all'
}

/** Props of the schedule section the core injects. */
export interface ControlSchedulesProps {
  scheduleEnabled: boolean
  intervalMinutes: number
  savingSchedule: boolean
  manualSyncing: boolean
  onManualScrapeNow: () => void | Promise<void>
  onUpdateSchedule: (enabled: boolean, minutes: number) => void | Promise<void>
}

/** Everything a control page needs from the core. `useStore` is a React hook: call it at the top of the page hook. */
export interface ControlHost {
  useStore: <T>(selector: (s: ControlStoreActions) => T) => T
  ScrapeLogs: ComponentType<ControlLogsProps>
  SchedulesSection: ComponentType<ControlSchedulesProps>
}
