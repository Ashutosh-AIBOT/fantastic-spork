import { useCardActivity } from '../lib/activity/use-card-activity'
import { useVoidUi } from '../lib/void-ui'
import { useCosmos } from '../lib/cosmos'
import { usePeople } from '../lib/people'
import { SystemPick } from '../components/SystemPick'
import { useWorld } from '../lib/world'
import { useCreateCardUi } from '../lib/create-card-ui'
import React from 'react'
import type { Company } from '../../../shared/company-contract'
import type { DashboardProject, ProfileHub } from '../../../shared/dashboard-contract'
import type { Profile } from '../../../shared/types'
import { isProfileHomeId } from '../../../shared/profile-home'
import { AuthChromePane, type AuthChromePhase } from '../components/AuthChromePane'
import { CompanyObservabilityView } from '../components/observability/CompanyObservabilityView'
import { ProfileHubView } from '../components/hubs/ProfileHubView'
import { HubsPage } from '../../../hubs/ui'
import { HomeMessage } from '../components/browser/nav-mode'
import { StartPage } from '../components/browser/StartPage'
import { SlackViewport } from '../../../All-Scrapping/suites-collection/full-control/slack/renderer'
import { CosmicWorkspaceView } from '../../../cards-collection/freelancer/renderer'
import { DashboardView } from '../../../cards-collection/freelancer/renderer'
import { WorkspaceCardContent } from '../components/workspace-card'
import { IdentityCardContent } from '../components/identity-card'
import { PlanetCardContent } from '../components/planet-card'
import { PlaceCardContent } from '../components/place-card'
import { CosmosCardContent } from '../components/cosmos-card'
import { profileKind } from '../../../shared/contracts/profiles'
import { profileHomeOf } from '../lib/profile-home-open'
import { SmartAiContent } from '../components/smart-ai/SmartAiContent'
import { CardCommonPage, CardPassport, CardTodayStrip, isCommonTab } from '../components/smart-ai'
import { ProjectAboutPage } from '../components/project-card'
import { CardErrorBoundary } from '../components/CardErrorBoundary'
import { useSpecialCardUi } from '../lib/special-card-ui'
import { useDashboardStore } from '../hooks/useDashboard'
import { AgentDownGate } from '../components/cards/AgentDownGate'

export interface AppViewRouterProps {
  splitOn: boolean
  browserAuthBusy: boolean
  authPhase: AuthChromePhase | null
  handleAuthDockBounds: () => void
  handleCancelChrome: () => void
  whatsappSigningIn: boolean
  showCompanyObservability: boolean
  activeCompany: Company | null
  companyProfiles: Profile[]
  projectsList: DashboardProject[]
  setShowCompanyObservability: (show: boolean) => void
  setTopbarMode: (mode: 'card' | 'browser') => void
  activeHub: ProfileHub | null
  activeProfile?: Profile | null
  setActiveHub: (hub: ProfileHub | null) => void
  topbarMode: 'card' | 'browser'
  isNewTab: boolean
  handleOmniboxNavigate: (url: string) => void
  handleBoundsChange: () => void
  showObserverView: boolean
  setShowObserverView: (show: boolean) => void
  showCosmicCard: boolean
  sidebarLook?: 'minimal' | 'ancient' | 'new-cosmic' | 'basic'
  showDashboard: boolean
  showEmbed: boolean
  basicActiveTab: string
  /** Home mode on its first, empty tab: the small Home message instead of the New Tab page. */
  homeStart?: boolean
  /** Profile Card Hub mode: the hub screens replace the main page. */
  hubsPage?: { companyId: string; readOnly: boolean }
}

export const AppViewRouter: React.FC<AppViewRouterProps> = ({
  splitOn,
  browserAuthBusy,
  authPhase,
  handleAuthDockBounds,
  handleCancelChrome,
  whatsappSigningIn,
  showCompanyObservability,
  activeCompany,
  companyProfiles,
  projectsList,
  setShowCompanyObservability,
  setTopbarMode,
  activeHub,
  activeProfile,
  setActiveHub,
  topbarMode,
  isNewTab,
  handleOmniboxNavigate,
  handleBoundsChange,
  showCosmicCard,
  sidebarLook,
  showDashboard,
  showEmbed,
  basicActiveTab,
  homeStart,
  hubsPage
}) => {
  const systemWorld = useWorld((s) => s.world === 'system')
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const cosmicSelectedCardId = useDashboardStore((s) => s.cosmicSelectedCardId)
  const isProfileHome = isProfileHomeId(cosmicSelectedCardId)
  const cosmosLevel = useSpecialCardUi((s) => s.cosmosLevel)
  const placeId = useSpecialCardUi((s) => s.placeId)
  const cosmosPath = useCosmos((s) => s.path)
  const currentVoid = useVoidUi((s) => s.current)
  const personId = usePeople((s) => s.activeId)
  const selectedCardType = cosmicSelectedCardId ? projectsList.find((p) => p.id === cosmicSelectedCardId)?.cardType : undefined
  const activityCtx = useCardActivity({ specialKind, cosmosLevel, placeId, voidId: currentVoid, path: cosmosPath, personId, companyId: activeCompany?.id ?? null, profileId: activeProfile?.id ?? null, selectedCardId: cosmicSelectedCardId, isProfileHome, cardType: selectedCardType })
  return (
    <main className={`main-column${splitOn ? ' is-split' : ''} u-bg`}>
      {browserAuthBusy && authPhase ? (
        <AuthChromePane
          phase={authPhase}
          onBoundsChange={handleAuthDockBounds}
          onCancel={handleCancelChrome}
        />
      ) : null}

      {whatsappSigningIn ? (
        <div className="auth-pane-banner" role="status">
          Scan the WhatsApp QR code in the right pane to sign in.
        </div>
      ) : null}

      <CardErrorBoundary cardId={activityCtx.cardId} level={activityCtx.level} path={activityCtx.path} resetKey={activityCtx.cardId}>
      {specialKind || (topbarMode === 'card' && cosmicSelectedCardId) ? <><CardTodayStrip /><CardPassport /></> : null}
      {specialKind === 'workspace' ? (
        <WorkspaceCardContent activeCompany={activeCompany} />
      ) : specialKind === 'identity' ? (
        <IdentityCardContent />
      ) : specialKind === 'planet' ? (
        <PlanetCardContent />
      ) : specialKind === 'place' ? (
        <PlaceCardContent />
      ) : specialKind === 'cosmos' ? (
        <CosmosCardContent />
      ) : (specialKind === 'profile' || (isProfileHome && cosmicSelectedCardId)) && !basicActiveTab?.startsWith('c:preset:') && !basicActiveTab?.startsWith('c:link:') ? (
        (() => {
          const targetProfile = (activeProfile && profileKind(activeProfile) !== 'observer' ? activeProfile : null) ?? companyProfiles.find((p) => profileKind(p) !== 'observer') ?? activeProfile ?? companyProfiles[0] ?? null
          const homeCardId = isProfileHome && cosmicSelectedCardId ? cosmicSelectedCardId : profileHomeOf(targetProfile).cardId
          return (
            <SmartAiContent
              project={
                projectsList.find((p) => p.id === homeCardId) ?? {
                  id: homeCardId,
                  name: 'Profile Home',
                  clientName: 'Profile Home',
                  profileId: targetProfile?.id ?? 'vp-ashutosh-pr-content-1',
                  teamId: `pending-${homeCardId}`,
                  teamName: 'Profile Home',
                  appId: 'slack',
                  tokenSource: 'oauth',
                  sourcePreference: 'browser_only',
                  sources: [],
                  monitors: [],
                  powers: {},
                  cardType: 'smart_ai',
                  createdAt: new Date().toISOString()
                }
              }
              openGroup={basicActiveTab === 'xomni' ? 'xomni' : 'dash'}
            />
          )
        })()
      ) : cosmicSelectedCardId && !isProfileHome && (isCommonTab(basicActiveTab) || basicActiveTab === 'about') ? (
        // An L12 Project card's START / SMART AI / Keys / Logs pages: the same pages as every card.
        <section className="ws-content is-bare s-9f5515c8">{basicActiveTab === 'about' ? <ProjectAboutPage project={projectsList.find((p) => p.id === cosmicSelectedCardId)} /> : <CardCommonPage tab={basicActiveTab!} />}</section>
      ) : hubsPage ? (
        <HubsPage companyId={hubsPage.companyId} readOnly={hubsPage.readOnly} />
      ) : showCompanyObservability ? (
        <CompanyObservabilityView
          company={activeCompany}
          profiles={companyProfiles}
          projects={projectsList}
          onClose={() => setShowCompanyObservability(false)}
          onSelectProject={(pId) => {
            setShowCompanyObservability(false)
            setTopbarMode('card')
            useDashboardStore.getState().setCosmicNavigation('all', pId)
            useDashboardStore.getState().openDashboard()
          }}
        />
      ) : activeHub ? (
        <ProfileHubView
          hub={activeHub}
          profile={activeProfile || null}
          projects={projectsList}
          onClose={() => setActiveHub(null)}
          onSelectProject={(pId) => {
            setActiveHub(null)
            setTopbarMode('card')
            useDashboardStore.getState().setCosmicNavigation('all', pId)
            useDashboardStore.getState().openDashboard()
          }}
        />
      ) : (showCosmicCard && topbarMode === 'card') ? (
        <CosmicWorkspaceView sidebarLook={sidebarLook} />
      ) : topbarMode === 'browser' ? (
        isNewTab && homeStart ? (
          <HomeMessage />
        ) : isNewTab ? (
          <StartPage
            onNavigate={handleOmniboxNavigate}
            onOpenCreateCard={() => useCreateCardUi.getState().open('freelance')}
          />
        ) : (
          <div className={`main-embed${splitOn ? ' is-split' : ''} flex-1 flex flex-col w-full h-full relative`}>
            <SlackViewport hasActiveProfile={true} showScrapeNavbar={false} onBoundsChange={handleBoundsChange} />
            <AgentDownGate tab={basicActiveTab} />
            {splitOn ? (
              <div className="split-pane-label" aria-hidden>
                Split
              </div>
            ) : null}
          </div>
        )
      ) : showCosmicCard ? (
        <CosmicWorkspaceView sidebarLook={sidebarLook} />
      ) : showDashboard ? (
        systemWorld ? <SystemPick /> : <DashboardView /> // the older Client projects page is for the owner's own cards, never the system's
      ) : showEmbed ? (
        <div className={`main-embed${splitOn ? ' is-split' : ''} flex-1 flex flex-col w-full h-full relative`}>
          <SlackViewport hasActiveProfile={true} showScrapeNavbar={basicActiveTab === 'slack'} onBoundsChange={handleBoundsChange} />
          <AgentDownGate tab={basicActiveTab} />
          {splitOn ? (
            <div className="split-pane-label" aria-hidden>
              Split
            </div>
          ) : null}
        </div>
      ) : (
        <StartPage
          onNavigate={handleOmniboxNavigate}
          onOpenCreateCard={() => useCreateCardUi.getState().open('freelance')}
        />
      )}
      </CardErrorBoundary>
    </main>
  )
}
