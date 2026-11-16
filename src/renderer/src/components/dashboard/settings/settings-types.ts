import type { DashboardProject } from '../../../../../shared/dashboard-contract'

export type SettingsTabKey =
  | 'general'
  | 'powers'
  | 'ai'
  | 'documents'
  | 'sources'
  | 'channels'
  | 'schedule'
  | 'dashboard'
  | 'sidebar'
  | 'danger'

export interface BaseTabProps {
  project: DashboardProject
}
