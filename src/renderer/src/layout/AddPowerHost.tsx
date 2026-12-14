import React from 'react'
import { LazyAddPowerPage } from '../../../cards-collection/freelancer/renderer'
import { useAddPowerUi } from '../lib/add-power-ui'
import { useDashboardStore } from '../hooks/useDashboard'
import { ModalShell } from './ModalShell'

/** The dedicated Add Power page for the card that asked for it. Mount once in the app. */
export function AddPowerHost(): React.JSX.Element | null {
  const { projectId, hide } = useAddPowerUi()
  const project = useDashboardStore((s) => s.snapshot?.projects.find((p) => p.project.id === projectId)?.project)
  if (!projectId || !project) return null
  return (
    <ModalShell title="Add Power" icon="⚡" subtitle={project.name} label="Add Power" wide onClose={hide}>
      <React.Suspense fallback={null}><LazyAddPowerPage project={project} /></React.Suspense>
    </ModalShell>
  )
}
