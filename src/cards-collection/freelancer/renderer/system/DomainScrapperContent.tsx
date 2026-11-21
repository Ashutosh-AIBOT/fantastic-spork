import React, { useMemo } from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import type { OpenGroup } from '../workspace-nav'
import { FollowingFeed } from '../add-power/FollowingFeed'
import { cardScope } from '../add-power/scope-api'
import { SiteList } from '../add-power/SiteList'
import { useScraping } from '../add-power/use-scraping'
import { AgentChat } from './AgentChat'
import { CardNumbers } from './CardNumbers'
import { ReadControl } from './ReadControl'

const tile: React.CSSProperties = { flex: '1 1 160px', padding: 16, borderRadius: 14, background: 'rgba(255,255,255,0.04)' }
/** The number of the domain a system card is about: `sys-003-news` is domain 3. */
export const domainOfCard = (id: string): number => Number(/^sys-(\d+)-/.exec(id)?.[1] ?? 0)

/**
 * The middle of a Domain Scrapper card, in the same cockpit as Freelancer: Dashboard (what is new from its websites and the websites themselves, each with its switch),
 * Talk to Project AI (ask about what the card follows) and the settings page (read them now, switch each website). No chat apps and no Google sign-in.
 */
export function DomainScrapperContent({ project, openGroup }: { project: DashboardProject; openGroup: OpenGroup }): React.JSX.Element {
  const domain = domainOfCard(project.id)
  const api = useMemo(() => cardScope(project.id), [project.id])
  const scraping = useScraping(api)
  const dom = scraping.view?.domains[domain]
  const sites = <SiteList api={api} domain={domain} view={scraping.view} busy={scraping.busy} onToggle={(k, on) => void scraping.toggle(k, on)} />
  if (openGroup === 'xomni') return <section className="ws-content is-bare" aria-label={project.name} data-testid="domain-scrapper-content" style={{ flex: '1 1 0%', minHeight: 0, padding: '18px 22px', display: 'flex', flexDirection: 'column' }}><AgentChat project={project} /></section>
  return (
    <section className="ws-content is-bare" aria-label={project.name} data-testid="domain-scrapper-content" style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
      <p className="powers-hint" style={{ margin: 0 }}>Domain Scrapper · {project.clientName}</p>
      <h3 style={{ margin: '2px 0 16px' }}>{project.name}</h3>
      {openGroup === 'settings' ? <><ReadControl api={api} domain={domain} refreshKey={scraping.view?.overrides} />{sites}</> : null}
      {openGroup !== 'settings' ? (
        <>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
            <div style={tile}><small>Domain</small><div style={{ fontSize: 16, fontWeight: 700 }}>{project.clientName}</div><small className="powers-hint">{dom ? `${dom.on} of ${dom.total} websites on` : 'checking…'}</small></div>
            <div style={tile}><small>Section</small><div style={{ fontSize: 16, fontWeight: 700 }}>{project.name.split(' · ').slice(1).join(' · ') || project.name}</div><small className="powers-hint">fixed for this card</small></div>
          </div>
          <CardNumbers api={api} domain={domain} projectName={project.name} version={scraping.view?.overrides} />
          <FollowingFeed projectId={project.id} refreshKey={scraping.view?.overrides} show="feed" />
          <h4 style={{ margin: '20px 0 8px' }}>Websites of this card</h4>
          <ReadControl api={api} domain={domain} refreshKey={scraping.view?.overrides} />
          {sites}
        </>
      ) : null}
    </section>
  )
}
