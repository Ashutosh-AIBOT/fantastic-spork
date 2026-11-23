import type React from 'react'
import { useWorkspaceContent, type WorkspaceContentProps } from './workspace-content/use-workspace-content'
import { renderBody } from './workspace-content/render-body'
import DashboardPage from './DashboardPage'
import { DomainScrapperContent } from './system/DomainScrapperContent'
import { SmartAiContent } from '../../../renderer/src/components/smart-ai'

export type { WorkspaceContentProps }

/** A Domain Scrapper card has its own middle (its websites and what they published) except on a website tab, which is the live page like any link tab; every other card has the usual one. */
export default function WorkspaceContent(props: WorkspaceContentProps): React.ReactElement {
  if (props.project.cardType === 'smart_ai' && (props.nav.openGroup === 'dash' || props.nav.openGroup === 'xomni')) return <SmartAiContent project={props.project} openGroup={props.nav.openGroup} /> // a Smart AI card has its own Dashboard and Xomni
  return props.project.cardType === 'domain_scraper' && !String(props.nav.selection ?? '').startsWith('c:preset:site:') ? <DomainScrapperContent project={props.project} openGroup={props.nav.openGroup} /> : <StandardContent {...props} />
}

function StandardContent(props: WorkspaceContentProps): React.ReactElement {
  const d = useWorkspaceContent(props)
  const { view, summary, project, snapshot, nav, syncing, onSync, onOpenSettings, onSelect, identity, title, desc, setControlSource, primarySource, controlModalElement } = d
  if (nav.openGroup === 'dash') {
    return (
      <section className="ws-content is-bare" aria-label="Dashboard">
        <DashboardPage
          view={view}
          summary={summary}
          project={project}
          snapshot={snapshot}
          syncing={syncing}
          onSync={onSync}
          onOpenSettings={onOpenSettings}
          onSelect={onSelect}
          onOpenControl={() => {
            if (primarySource) setControlSource(primarySource)
            else onOpenSettings()
          }}
        />
        {controlModalElement}
      </section>
    )
  }

  const { body, bare } = renderBody(d)
  if (bare) {
    return (
      <>
        <section
          className="ws-content is-bare"
          aria-label={title}
          style={{ flex: '1 1 0%', height: '100%', minHeight: 0, width: '100%' }}
        >
          {body}
        </section>
        {controlModalElement}
      </>
    )
  }

  return (
    <>
      <section
        className="ws-content"
        aria-label={title}
        style={{ flex: '1 1 0%', height: '100%', minHeight: 0, width: '100%' }}
      >
        <div className="ws-content-scroll">
          <div className="ws-content-inner">
            <p className="ws-content-eyebrow">{identity.name}</p>
            <h4 className="ws-content-title">{title}</h4>
            <p className="ws-content-desc">{desc}</p>
            <div className="ws-content-body">{body}</div>
          </div>
        </div>
      </section>
      {controlModalElement}
    </>
  )
}
