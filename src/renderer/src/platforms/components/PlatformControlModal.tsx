import React from 'react'
import type { DashboardProject, ProjectSource } from '../../../../shared/dashboard-contract'
import type { ControlHost } from '../../../../components/kit'
import { ScrapeLogExplorer, WorkspaceSchedulesSection } from '../../../../cards-collection/freelancer/renderer'
import { useDashboardStore } from '../../hooks/useDashboard'
import { surfaceControlPage } from '../../lib/suite-slots'

export interface PlatformControlModalProps {
  open: boolean
  project: DashboardProject
  source: ProjectSource | null
  onClose: () => void
  onSaved: () => void
}

/** The core pieces a suite's control page may not import itself: the real store hook, the scrape logs and the schedule section. */
const buildHost = (): ControlHost => ({
  useStore: useDashboardStore,
  ScrapeLogs: ScrapeLogExplorer,
  SchedulesSection: WorkspaceSchedulesSection
})

export const PlatformControlModal: React.FC<PlatformControlModalProps> = ({
  open,
  project,
  source,
  onClose,
  onSaved
}) => {
  if (!open || !source) return null

  const platform =
    source.platform ||
    (source.id.includes('teams')
      ? 'teams'
      : source.id.includes('whatsapp')
        ? 'whatsapp'
        : 'slack')

  const ControlPage = surfaceControlPage(platform) ?? surfaceControlPage('slack')
  if (!ControlPage) return null

  return (
    <ControlPage
      open={open}
      project={project}
      source={source}
      onClose={onClose}
      onSaved={onSaved}
      host={buildHost()}
    />
  )
}
