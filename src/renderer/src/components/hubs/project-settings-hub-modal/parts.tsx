import React from 'react'
import type { DashboardProject, DashboardScheduleInterval } from '../../../../../shared/dashboard-contract'

export interface ProjectSettingsHubModalProps {
  open?: boolean
  project: DashboardProject
  activePlatform?: string | null
  onClose: () => void
  onSaved?: () => void
  onOpenDashboardRules?: () => void
}

export type SettingsTab = 'schedules' | 'channels' | 'rules'

export const SCHEDULE_INTERVAL_OPTIONS: Array<{
  value: DashboardScheduleInterval
  label: string
  sublabel: string
}> = [
  { value: 0.333, label: '20s', sublabel: 'Ultra-fast realtime polling' },
  { value: 0.5, label: '30s', sublabel: 'High frequency polling' },
  { value: 1, label: '1m', sublabel: 'Standard continuous polling' },
  { value: 5, label: '5m', sublabel: 'Balanced background polling' }
]

export const cardBoxStyle: React.CSSProperties = {
  background: 'var(--surface-1)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  padding: '16px 18px',
  display: 'flex'
}
