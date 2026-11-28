import React from 'react'
import { CardCommonPage, isCommonTab } from '../smart-ai'
import { useProfileStore } from '../../hooks/useProfiles'
import { useActiveUserCards, useCompaniesList } from '../../lib/card-data'
import { useCosmos, useObservatory } from '../../lib/cosmos'
import { usePersonOn } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { CardXomniView } from '../cards/CardShell'
import { LiveAgentTabView } from '../cards/LiveAgentTabView'
import { IdentityOverviewPage } from './IdentityOverviewPage'
import { IdentityWorkspacesPage } from './IdentityWorkspacesPage'

interface IdentityCardContentProps {
  overrideTab?: string
}

/** Main content router for the dedicated Planet-User-Identity Card. */
export function IdentityCardContent({ overrideTab }: IdentityCardContentProps = {}): React.JSX.Element {
  const storeTab = useSpecialCardUi((s) => s.activeTab)
  const activeTab = overrideTab ?? storeTab
  const planet = useCosmos((s) => s.path.planet)
  const isVoidPlans = useObservatory((s) => s.view) === 'voidplans'
  const person = usePersonOn(planet)
  const { workspaces, userCompanies } = useCompaniesList()
  const profiles = useProfileStore((s) => s.profiles)
  const userCards = useActiveUserCards()

  const personName = person?.name ?? 'Identity'

  if (isCommonTab(activeTab)) return <CardCommonPage tab={activeTab} />
  if (activeTab === 'about') {
    return (
      <section className="ws-content is-bare s-2372ee4c" data-testid="identity-card-about">
        <div className="u-s2 u-bd s-ad6824da">
          <div className="page-header">
            <span className="icon-tile" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" /></svg>
            </span>
            <h1 className="s-bc031727">About {personName}</h1>
          </div>
          <p className="u-sec s-e5fd770e">
            L8 Identity in {isVoidPlans ? 'Voids Plans' : 'Earthly Being'} · {workspaces.length} Working Space(s), {userCompanies.length} Company(ies), {profiles.length} Profile(s), {userCards.length} Card(s).
          </p>
        </div>
      </section>
    )
  }

  if (activeTab === 'hermes' || activeTab === 'paperclip' || activeTab === 'openclaw') {
    return <LiveAgentTabView agent={activeTab} cardId={`l8:${person?.id ?? 'identity'}`} entityName={personName} />
  }

  if (activeTab === 'xomni') {
    return (
      <CardXomniView
        testId="identity-card-xomni"
        level="L8"
        scope="workspace"
        id={`l8:${person?.id ?? 'identity'}`}
        title="Observer Xomni"
        hint="Ask across all workspaces, profiles, and project cards of this identity."
        suggestions={['Summarize all 8 working spaces', 'What needs attention across my identity?']}
      />
    )
  }

  if (activeTab === 'workspaces') {
    return (
      <section className="ws-content is-bare s-2372ee4c">
        <IdentityWorkspacesPage workspaces={workspaces} profiles={profiles} cards={userCards} />
      </section>
    )
  }

  return (
    <section className="ws-content is-bare s-2372ee4c">
      <IdentityOverviewPage
        personName={person?.name ?? 'Identity'}
        planetId={planet}
        isVoidPlans={isVoidPlans}
        workspaceCount={workspaces.length}
        companyCount={userCompanies.length}
        profileCount={profiles.length}
        cardCount={userCards.length}
      />
    </section>
  )
}
