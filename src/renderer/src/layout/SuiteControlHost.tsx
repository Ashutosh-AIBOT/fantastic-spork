import React from 'react'
import { suiteRegistry } from '../../../shared/suites'
import { AgentWorkPanel } from '../../../suites-collection/full-control/agentwork/renderer'
import { NaukriControlPanel, NaukriJobsPage } from '../../../suites-collection/jobportals-scrapper/naukri/renderer'
import { useSuiteControlStore } from '../lib/suite-control-store'
import { ModalShell } from './ModalShell'

type PanelProps = { projectId: string; projectName: string }

/**
 * Where a suite's own control panel plugs into the app: suite id -> panel component. A new suite that
 * offers a `panel` control adds one line here; chat platforms keep their existing control modal.
 */
const PANELS: Record<string, React.ComponentType<PanelProps>> = {
  agentwork: AgentWorkPanel,
  naukri: NaukriControlPanel
}

/** Extra pages of a suite (`views` in its manifest): suite id -> view id -> page. */
const VIEWS: Record<string, Record<string, React.ComponentType>> = { naukri: { jobs: NaukriJobsPage } }

export function SuiteControlHost(): React.JSX.Element | null {
  const open = useSuiteControlStore((s) => s.open)
  const close = useSuiteControlStore((s) => s.close)
  const suite = open ? suiteRegistry.get(open.suiteId) : undefined
  const View = open?.view ? VIEWS[open.suiteId]?.[open.view] : undefined
  const Panel = View ?? (open ? PANELS[open.suiteId] : undefined)
  if (!open || !suite || !Panel) return null
  const title = open.view ? suite.views?.find((v) => v.id === open.view)?.label ?? suite.name : `${suite.name} Control`
  return (
    <ModalShell title={title} icon={suite.icon} subtitle={open.projectName} label={`${suite.name} control`} onClose={close}>
      {View ? <View /> : <Panel projectId={open.projectId} projectName={open.projectName} />}
    </ModalShell>
  )
}
