import { xomniBody } from './xomni-body'
import { slackBody } from './slack-body'
import React from 'react'
import CentreContent from '../CentreContent'
import CentreVisuals from '../CentreVisuals'
import { DetailBody, GuideDetailBody } from '../guide-content'
import ProjectSettingsTab from '../ProjectSettingsTab'
import { detailKeyOf, guideSectionOf, isDetailId, isGuideId, isVisualId, visualKeyOf } from '../workspace-nav'

import { LockedSuiteBody, isSuiteOn, suiteOfSelection } from './suite-gate'
import type { ContentData } from './use-workspace-content'

/** Picks what the centre shows for the current selection. */
export function renderBody(d: ContentData): { body: React.ReactNode; bare: boolean } {
  const { project, nav, centre, leftSidebar, rightSidebar, sel, onOpenSettings } = d
  let body: React.ReactNode
  let bare = false

  // A suite's screens appear only when the card has added its power; until then, information and Add Power.
  const suiteId = suiteOfSelection(nav, project)
  if (suiteId && !isSuiteOn(project, suiteId)) {
    return { body: <LockedSuiteBody project={project} suiteId={suiteId} onOpenSettings={onOpenSettings} />, bare: true }
  }

  if (nav.openGroup === 'xomni') {
    ;({ body, bare } = xomniBody(d))
  } else if (nav.openGroup === 'slack') {
    body = slackBody(d)
    bare = true
  } else if (nav.openGroup === 'settings') {
    body = <ProjectSettingsTab project={project} />
    bare = true
  } else if (nav.openGroup === 'viz') {
    body = (
      <CentreVisuals
        visuals={centre.visuals}
        only={sel && isVisualId(sel) ? visualKeyOf(sel) : undefined}
      />
    )
  } else if (nav.openGroup === 'info') {
    if (sel && isDetailId(sel)) {
      body = <DetailBody data={rightSidebar} detailKey={detailKeyOf(sel)} />
    } else if (sel && isGuideId(sel)) {
      body = <GuideDetailBody data={leftSidebar} section={guideSectionOf(sel)} />
    } else {
      // Project info has no body of its own — only rows do. Reaching it from
      // the rail before picking a row must not pretend to be the Dashboard.
      body = (
        <p className="ws-empty">
          Pick a row under Project info — needs reply, blockers, requirements, history — to see what
          this card has learned.
        </p>
      )
    }
  } else {
    // dash — the project overview
    body = <CentreContent centre={centre} />
  }

  return { body, bare }
}
