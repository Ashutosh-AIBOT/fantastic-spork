// Shared types for the control sidebar parts: props, tab ids, state and action bundles.
import type { DashboardProject, ProjectSource } from '../../../../../shared/dashboard-contract'
import type { useControlState } from './use-control-state'
import type { useControlActions } from './use-control-actions'
import type { AppId } from '../../../../../shared/types'

export interface PlatformControlSidebarProps {
  open: boolean
  platform: AppId
  project: DashboardProject
  source: ProjectSource
  onClose: () => void
  onReauthenticate: () => void
  onSaved?: () => void
  initialWidth?: number
}

export type ControlTab = 'channels' | 'schedules' | 'logs'

export type ControlState = ReturnType<typeof useControlState>
export type ControlActions = ReturnType<typeof useControlActions>
