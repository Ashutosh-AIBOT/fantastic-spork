import React, { useEffect } from 'react'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useCosmos, useObservatory } from '../../lib/cosmos'
import { usePersonOn } from '../../lib/people'
import { PersonPage } from './person/PersonPage'
import { personBySlug } from '../../../../voidsplan'
import { SmartAiDashboard } from './SmartAiDashboard'
import { SmartAiXomni } from './SmartAiXomni'
import { PAGE_KEY, slugOfCard } from './smart-pages'
import { CardCommonPage, isCommonTab } from './card-common/card-common'

/** The middle of a Smart AI card: a page of the old profile Home (About me, Targets, Check-in ... and the person Dashboard with the goal), Xomni, or the laptop and agents overview. Hermes, Paperclip, OpenClaw and System health are tabs (live pages at their own addresses), so they never come here. */
export function SmartAiContent({ project, openGroup }: { project: DashboardProject; openGroup: string }): React.JSX.Element {
  const active = useDashboardStore((s) => s.basicActiveTab)
  const planet = useCosmos((s) => s.path.planet)
  const activePerson = usePersonOn(planet)
  const isVoidPlans = useObservatory((s) => s.view) === 'voidplans'
  // These pages are drawn by the app: the native page of a tab that was open (Hermes, Paperclip ...) must not stay on top. Repeated a few times because other code can show it again a moment after a click.
  useEffect(() => {
    const hide = (): void => { void window.api?.profiles?.setEmbedVisible?.(false); void window.api?.profiles?.clearCardSlackEmbed?.() }
    hide(); const timers = [60, 250, 800].map((ms) => setTimeout(hide, ms)); return () => timers.forEach(clearTimeout)
  }, [active, openGroup])
  const person =
    personBySlug(slugOfCard(project.id) ?? undefined) ??
    (activePerson ? { id: activePerson.id } : null) ??
    (isVoidPlans ? personBySlug('ashutosh') : null)
  const go = (page: string): void => useDashboardStore.getState().setBasicNavigation(project.id, page === 'dashboard' ? 'dashboard' : `${PAGE_KEY}${page}`)
  if (openGroup === 'xomni') return <SmartAiXomni project={project} />
  const C_PAGE_KEY = 'c:page:'
  const page = active?.startsWith(PAGE_KEY)
    ? active.slice(PAGE_KEY.length)
    : active?.startsWith(C_PAGE_KEY)
      ? active.slice(C_PAGE_KEY.length)
      : 'dashboard'
  if (isCommonTab(page)) return <section className="ws-content is-bare" aria-label={project.name} style={{ flex: '1 1 0%', minHeight: 0, display: 'flex' }}><CardCommonPage tab={page} /></section>
  return (
    <section className="ws-content is-bare" aria-label={project.name} data-testid="smart-ai-page" style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
      {person ? <PersonPage personId={person.id} profileId={project.profileId} page={page} go={go} /> : null}
      {page === 'dashboard' ? <SmartAiDashboard project={project} /> : null}
    </section>
  )
}
