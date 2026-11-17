import type { DashboardProject, ProjectSource } from '../../../../../shared/dashboard-contract'

export interface TeamsControlModalProps {
  open: boolean
  onClose: () => void
  project: DashboardProject
  source: ProjectSource
  onSaved?: () => void
}

export type ControlTab = 'channels' | 'schedules' | 'logs'
