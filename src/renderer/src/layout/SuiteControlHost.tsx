import React from 'react'
import { suiteRegistry } from '../../../shared/suites'
import { AgentWorkPanel } from '../../../suites-collection/full-control/agentwork/renderer'
import { useSuiteControlStore } from '../lib/suite-control-store'
import { ModalShell } from './ModalShell'

type PanelProps = { projectId: string; projectName: string }

/**
 * Where a suite's own control panel plugs into the app: suite id -> panel component. A new suite that
 * offers a `panel` control adds one line here; chat platforms keep their existing control modal.
 */
const PANELS: Record<string, React.ComponentType<PanelProps>> = {
  agentwork: AgentWorkPanel
}

export function SuiteControlHost(): React.JSX.Element | null {
  const open = useSuiteControlStore((s) => s.open)
  const close = useSuiteControlStore((s) => s.close)
  const suite = open ? suiteRegistry.get(open.suiteId) : undefined
  const Panel = open ? PANELS[open.suiteId] : undefined
  if (!open || !suite || !Panel) return null
  return (
    <ModalShell title={`${suite.name} Control`} icon={suite.icon} subtitle={open.projectName} label={`${suite.name} control`} onClose={close}>
      <Panel projectId={open.projectId} projectName={open.projectName} />
    </ModalShell>
  )
}
