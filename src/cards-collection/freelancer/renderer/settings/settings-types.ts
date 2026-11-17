import type { DashboardProject } from '../../../../shared/dashboard-contract'

export type SettingsTabKey =
  | 'general'
  | 'activity'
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
