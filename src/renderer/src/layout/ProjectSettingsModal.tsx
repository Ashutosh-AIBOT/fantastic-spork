import React from 'react'
import type { DashboardProject } from '../../../shared/dashboard-contract'
import { ProjectSettingsTab } from '../../../cards-collection/freelancer/renderer'
import { ModalShell } from './ModalShell'

/**
 * THE project settings page. The navbar item shows ProjectSettingsTab inline; the right-rail gear shows the
 * very same component in this modal, so both entry points always have the same sections.
 */
export function ProjectSettingsModal({ project, onClose }: { project: DashboardProject; onClose: () => void }): React.JSX.Element {
  return (
    <ModalShell title="Project Settings" icon="⚙️" subtitle={project.name} onClose={onClose}>
      <ProjectSettingsTab project={project} />
    </ModalShell>
  )
}
