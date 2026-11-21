import { useMemo } from 'react'
import type { BaseAppLayoutKey } from '../../../shared/base-app-presets'
import type { DashboardProject } from '../../../shared/dashboard-contract'
import { cardWebsite } from '../lib/card-websites'
import { useSuiteControlStore } from '../lib/suite-control-store'
import { suiteControlFor, websiteOfTab } from './platform-control'

export interface ActiveControl {
  platform: string
  label: string
  hint?: string
  onClick: () => void
  /** Extra pages the suite offers beside its control. */
  views?: Array<{ id: string; label: string; icon: string; hint?: string; onClick: () => void }>
}

/**
 * The right-rail control button for the active tab. Slack/Teams/WhatsApp tabs run `openPlatformControl`
 * (the existing control modal); other registered suites (AgentWork, or any suite that offers a control
 * panel) open their own panel for the selected card.
 */
export function useActivePlatformControl(a: {
  topbarMode: string
  project: DashboardProject | null
  basicActiveTab: string | null | undefined
  activeUrl?: string | null
  layout?: BaseAppLayoutKey
  links?: ReadonlyArray<{ id: string; url: string }>
  openPlatformControl: () => void
}): ActiveControl | undefined {
  const openSuite = useSuiteControlStore((s) => s.openSuite)
  const { topbarMode, project, basicActiveTab, activeUrl, layout, links, openPlatformControl } = a
  return useMemo(() => {
    const c = suiteControlFor({ topbarMode, hasProject: Boolean(project), basicActiveTab, activeUrl, layout, links, websiteId: websiteOfTab(project?.cardType, basicActiveTab) })
    if (!c) return undefined
    const onClick =
      c.kind === 'platform' || !project
        ? openPlatformControl
        : () => openSuite({ suiteId: c.suite.id, projectId: project.id, projectName: project.name, siteId: c.siteId, siteName: c.siteId ? cardWebsite(project.id, c.siteId.replace(/^site:/, ''))?.name : undefined })
    const views = project ? c.views?.map((v) => ({ ...v, onClick: () => openSuite({ suiteId: c.suite.id, projectId: project.id, projectName: project.name, view: v.id }) })) : undefined
    return { platform: c.platform, label: c.label, hint: c.hint, onClick, views }
  }, [topbarMode, project, basicActiveTab, activeUrl, layout, links, openPlatformControl, openSuite])
}
