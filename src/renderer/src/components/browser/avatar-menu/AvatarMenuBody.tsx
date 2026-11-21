import React, { useState } from 'react'
import type { Company } from '../../../../../shared/company-contract'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import type { Profile } from '../../../../../shared/types'
import { cardLabel, cardsOfCompany, profilesOfCompany } from '../../../../../shared/company-scope'
import { groupProfilesByKind } from '../../../../../shared/company-tree'
import { profileKind } from '../../../../../shared/contracts/profiles'
import { useCardsMode } from '../../../lib/cards-mode'
import { useHomeView } from '../../../lib/cosmos'
import { useCreateCardUi } from '../../../lib/create-card-ui'
import { useDomainPick } from '../../../lib/domain-pick'
import { KNOWLEDGE_DOMAINS, domainByNumber } from '../../../../../shared/knowledge-domains'
import { Chip, MenuItem, MenuSection } from './MenuItem'

export interface AvatarMenuBodyProps {
  activeCompany: Company | null
  companies: Company[]
  activeProfile: Profile | null
  profiles?: Profile[]
  onSelectProfile?: (profile: Profile) => void
  allProjects?: DashboardProject[]
  activeProjectId?: string | null
  close: () => void
  onSelectCompany: (c: Company) => void
  onSelectProject?: (id: string) => void
  onAddCompany: () => void
  onOpenAddProfile?: () => void
  onOpenProfilesHub?: () => void
  onOpenSettings?: () => void
  onNewProject?: () => void
  onObserver?: () => void
}

/** What is selected right now, shown as a plain line (no switch button). */
const Current = ({ icon, label, testId }: { icon: string; label: string; testId?: string }): React.JSX.Element => (
  <div className="avatar-current" data-testid={testId}><span aria-hidden>{icon}</span><span>{label}</span></div>
)

/** The avatar menu in order: mode, working space, cards type, profile, card, settings. Each section shows what is current; buttons add or switch. */
export function AvatarMenuBody(p: AvatarMenuBodyProps): React.JSX.Element {
  const mode = useHomeView() ? 'home' : 'company'
  const cardsMode = useCardsMode((s) => s.mode)
  const [switchSpace, setSwitchSpace] = useState(false)
  const [switchCard, setSwitchCard] = useState(false)
  const [switchProfile, setSwitchProfile] = useState(false)
  const [switchDomain, setSwitchDomain] = useState(false)
  const domains = useDomainPick()
  const done = (fn?: () => void) => () => { p.close(); fn?.() }
  const profileName = p.activeProfile?.customName || p.activeProfile?.displayName || 'All Profiles'
  const cards = cardsOfCompany(p.activeCompany, p.companies, (p.allProjects ?? []) as Array<DashboardProject & { companyId?: string }>)
    .filter((c) => !p.activeProfile || c.profileId === p.activeProfile.id)
  const spaceProfiles = groupProfilesByKind(profilesOfCompany(p.activeCompany, p.companies, (p.profiles ?? []).filter((x) => x.id !== 'global-account-profile')))
  const pickProfile = (profile: Profile): void => {
    p.close()
    p.onSelectProfile?.(profile)
  }
  const kind = p.activeProfile ? profileKind(p.activeProfile) : null
  const profileIsCard = kind === 'observer' || kind === 'global'
  const domainLocked = kind === 'observer' || kind === 'global'
  const currentDomain = domainLocked ? undefined : domainByNumber(domains.filter)
  const currentCard = cards.find((c) => c.id === p.activeProjectId)
  const settings = <MenuSection title="Settings"><MenuItem icon="⚙️" label="Settings" hint="Ctrl+," onClick={done(p.onOpenSettings)} testId="menu-settings" /></MenuSection>
  const modeSection = (
    <MenuSection title={mode === 'home' ? 'Home' : 'Working Space'}>
      <Current icon={mode === 'home' ? '🏠' : '🏢'} label={mode === 'home' ? 'Home' : 'Working Space'} testId="menu-mode-current" />
    </MenuSection>
  )
  if (mode === 'home') return <>{modeSection}{settings}</>
  const others = p.companies.filter((c) => c.id !== p.activeCompany?.id)
  return (
    <>
      {modeSection}
      <MenuSection title="Working Space Name">
        <Current icon="🏢" label={p.activeCompany?.name ?? 'No working space'} testId="menu-company-current" />
        <div className="avatar-chips">
          <Chip icon="➕" label="+ New Working Space" onClick={() => { p.close(); p.onAddCompany() }} testId="menu-new-company" />
          <Chip icon="⇄" label={`Switch Working Space ${switchSpace ? '▴' : '▾'}`} onClick={() => setSwitchSpace((o) => !o)} testId="menu-switch-company" />
        </div>
        {switchSpace && others.length === 0 ? <div className="avatar-empty">No other working space yet</div> : null}
        {switchSpace ? others.map((c) => <MenuItem key={c.id} icon="🏢" label={c.name} onClick={() => { p.onSelectCompany(c); p.close() }} testId={`menu-company-${c.id}`} />) : null}
      </MenuSection>
      <MenuSection title="Cards Type">
        <Current icon={cardsMode === 'hub' ? '🧩' : '👤'} label={cardsMode === 'hub' ? 'Profile Card Hub' : 'Individual Profile Cards'} testId="menu-cards-current" />
      </MenuSection>
      <MenuSection title="Profile">
        <Current icon="👤" label={profileName} testId="menu-current-profile" />
        <div className="avatar-chips">
          {p.onOpenAddProfile ? <Chip icon="➕" label="+ Profile" onClick={done(p.onOpenAddProfile)} testId="menu-add-profile" /> : null}
          {p.onObserver ? <Chip icon="🔭" label="Observer" onClick={done(p.onObserver)} testId="menu-observer" /> : null}
          <Chip icon="👥" label="Profiles Hub" onClick={done(p.onOpenProfilesHub ?? p.onOpenSettings)} testId="menu-profiles-hub" />
          <Chip icon="⇄" label={`Switch Profile ${switchProfile ? '▴' : '▾'}`} onClick={() => setSwitchProfile((o) => !o)} testId="menu-switch-profile" />
        </div>
        {switchProfile ? <div className="avatar-card-list" data-testid="menu-profile-list">{spaceProfiles.length === 0 ? <div className="avatar-empty">No profiles yet</div> : spaceProfiles.map((sec) => <React.Fragment key={sec.kind}><div className="avatar-sub">{sec.label}</div>{sec.items.map((x) => <MenuItem key={`${sec.kind}-${x.id}`} icon="👤" label={x.customName || x.displayName} active={x.id === p.activeProfile?.id} onClick={() => pickProfile(x)} testId={`menu-profile-${x.id}`} />)}</React.Fragment>)}</div> : null}
      </MenuSection>
      <MenuSection title="Domain">
        <Current icon="🧭" label={currentDomain ? currentDomain.name : 'All Domains'} testId="menu-domain-current" />
        {domainLocked ? null : (
          <div className="avatar-chips"><Chip icon="⇄" label={`Switch Domain ${switchDomain ? '▴' : '▾'}`} onClick={() => setSwitchDomain((o) => !o)} testId="menu-switch-domain" /></div>
        )}
        {switchDomain && !domainLocked ? (
          <div className="avatar-card-list" data-testid="menu-domain-list">
            <MenuItem icon="🧭" label="All Domains" active={!currentDomain} onClick={() => { domains.setFilter(null); setSwitchDomain(false) }} testId="menu-domain-none" />
            {KNOWLEDGE_DOMAINS.map((d) => <MenuItem key={d.n} icon="" label={`${d.n}. ${d.name}`} active={currentDomain?.n === d.n} onClick={() => { domains.setFilter(d.n); setSwitchDomain(false) }} testId={`menu-domain-${d.n}`} />)}
          </div>
        ) : null}
      </MenuSection>
      <MenuSection title="Card">
        <Current icon={profileIsCard ? '👤' : '📁'} label={profileIsCard ? profileName : currentCard ? cardLabel(currentCard) : 'No card selected'} testId="menu-card-current" />
        <div className="avatar-chips">
          <Chip icon="➕" label="+ New Card" onClick={() => { p.close(); useCreateCardUi.getState().open('freelance') }} testId="menu-new-card" />
          {p.onNewProject ? <Chip icon="📁" label="+ Freelancer Project Card" onClick={done(p.onNewProject)} testId="menu-new-freelancer" /> : null}
          <Chip icon="⇄" label={`Switch Card ${switchCard ? '▴' : '▾'}`} onClick={() => setSwitchCard((o) => !o)} testId="menu-switch-card" />
        </div>
        {switchCard && cards.filter((c) => c.id !== p.activeProjectId).length === 0 ? <div className="avatar-empty">No other cards for this profile</div> : null}
        {switchCard ? <div className="avatar-card-list">{cards.filter((c) => c.id !== p.activeProjectId).map((c) => <MenuItem key={c.id} icon="📁" label={cardLabel(c)} onClick={() => { p.close(); p.onSelectProject?.(c.id) }} testId={`menu-card-${c.id}`} />)}</div> : null}
      </MenuSection>
      {settings}
    </>
  )
}
