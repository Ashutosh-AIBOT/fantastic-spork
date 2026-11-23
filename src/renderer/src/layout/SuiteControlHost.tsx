import React from 'react'
import { suiteRegistry } from '../../../shared/suites'
import { WebsiteControlPanel } from '../../../All-Scrapping/tester-website-scrapers/website-control/renderer'
import { AgentWorkPanel } from '../../../All-Scrapping/suites-collection/full-control/agentwork/renderer'
import { NotebookLmStudio } from '../../../All-Scrapping/suites-collection/automation-flows/notebooklm-studio/renderer'
import { NaukriControlPanel, NaukriJobsPage } from '../../../All-Scrapping/jobs-scrapper/naukri/renderer'
import { useDashboardStore } from '../hooks/useDashboard'
import { useSuiteControlStore } from '../lib/suite-control-store'
import { useTabUrl } from '../lib/tab-url'
import { ModalShell } from './ModalShell'
import { WEBSITE_CONTROL } from './platform-control'

type PanelProps = { projectId: string; projectName: string; onClose?: () => void; onOpenUrl?: (url: string) => void }

/**
 * Where a suite's own control panel plugs into the app: suite id -> panel component. A new suite that
 * offers a `panel` control adds one line here; chat platforms keep their existing control modal.
 */
const PANELS: Record<string, React.ComponentType<PanelProps>> = {
  agentwork: AgentWorkPanel,
  naukri: NaukriControlPanel,
  notebooklm: NotebookLmStudio
}

/** Extra pages of a suite (`views` in its manifest): suite id -> view id -> page. */
const VIEWS: Record<string, Record<string, React.ComponentType<{ projectId: string; projectName: string; onOpenUrl: (url: string) => void; onClose?: () => void }>>> = { naukri: { jobs: NaukriJobsPage }, notebooklm: { studio: (p) => <NotebookLmStudio projectId={p.projectId} projectName={p.projectName} onOpenUrl={p.onOpenUrl} onClose={p.onClose} /> } }

export function SuiteControlHost(): React.JSX.Element | null {
  const open = useSuiteControlStore((s) => s.open)
  const close = useSuiteControlStore((s) => s.close)
  const leave = (): void => { close(); window.dispatchEvent(new CustomEvent('layout-bounds-change')) }
  /** Show a job inside the card's own website tab (its signed-in session), then close the page. */
  const openJob = (projectId: string, url: string): void => {
    useTabUrl.getState().show(projectId, open?.suiteId ?? 'naukri', url)
    useDashboardStore.getState().setBasicNavigation(projectId, `c:preset:${open?.suiteId ?? 'naukri'}`)
    close()
  }
  if (open?.suiteId === WEBSITE_CONTROL.id && open.siteId) return (
    <ModalShell title={`${WEBSITE_CONTROL.name}`} icon={WEBSITE_CONTROL.icon} subtitle={open.projectName} label="Website control" wide bare onClose={close}>
      <WebsiteControlPanel siteId={open.siteId} siteName={open.siteName} projectName={open.projectName} onClose={leave} />
    </ModalShell>
  )
  const suite = open ? suiteRegistry.get(open.suiteId) : undefined
  const View = open?.view ? VIEWS[open.suiteId]?.[open.view] : undefined
  const Panel = open ? PANELS[open.suiteId] : undefined
  if (!open || !suite || !(View ?? Panel)) return null
  const title = open.view ? suite.views?.find((v) => v.id === open.view)?.label ?? suite.name : `${suite.name} Control`
  return (
    <ModalShell title={title} icon={suite.icon} subtitle={open.projectName} label={`${suite.name} control`} wide={suite.wide} bare={suite.wide} onClose={close}>
      {View ? <View projectId={open.projectId} projectName={open.projectName} onOpenUrl={(url) => openJob(open.projectId, url)} onClose={leave} /> : Panel ? <Panel projectId={open.projectId} projectName={open.projectName} onClose={leave} onOpenUrl={(url) => openJob(open.projectId, url)} /> : null}
    </ModalShell>
  )
}
