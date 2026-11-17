import React from 'react'
import type { Company } from '../../../../../shared/company-contract'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import type { Profile } from '../../../../../shared/types'
import { cardsOfCompany } from '../../../../../shared/company-scope'
import { useCardsMode } from '../../../lib/cards-mode'
import { useNavMode } from '../../../lib/nav-mode'
import { Chip, MenuItem, MenuSection, Segmented } from './MenuItem'
import { NewCardList } from './NewCardList'

export interface AvatarMenuBodyProps {
  activeCompany: Company | null
  companies: Company[]
  activeProfile: Profile | null
  allProjects?: DashboardProject[]
  activeProjectId?: string | null
  close: () => void
  onSelectCompany: (c: Company) => void
  onSelectProject?: (id: string) => void
  onAddCompany: () => void
  onOpenAddProfile?: () => void
  onOpenProfilesHub?: () => void
  onOpenSettings?: () => void
  onOpenObservability?: () => void
  onNewProject?: () => void
  onObserver?: () => void
}

/** The avatar menu in order: mode, working space, cards mode, profile, card, settings. Nothing is hidden by a setting. */
export function AvatarMenuBody(p: AvatarMenuBodyProps): React.JSX.Element {
  const { mode, setMode } = useNavMode()
  const { mode: cardsMode, setMode: setCardsMode } = useCardsMode()
  const done = (fn?: () => void) => () => { p.close(); fn?.() }
  const profileName = p.activeProfile?.customName || p.activeProfile?.displayName || 'All Profiles'
  const cards = cardsOfCompany(p.activeCompany, p.companies, (p.allProjects ?? []) as Array<DashboardProject & { companyId?: string }>)
    .filter((c) => !p.activeProfile || c.profileId === p.activeProfile.id)
  const settings = <MenuSection title="Settings"><MenuItem icon="⚙️" label="Settings" hint="Ctrl+," onClick={done(p.onOpenSettings)} testId="menu-settings" /></MenuSection>
  const modeSection = (
    <MenuSection title={mode === 'home' ? 'Home' : 'Working Space'}>
      <Segmented value={mode} options={[
        { id: 'home', icon: '🏠', label: 'Home', testId: 'menu-mode-home', onClick: () => { setMode('home'); p.close() } },
        { id: 'company', icon: '🏢', label: 'Working Space', testId: 'menu-mode-company', onClick: () => { setMode('company'); p.close() } }
      ]} />
    </MenuSection>
  )
  if (mode === 'home') {
    return <>{modeSection}<MenuSection title="Account"><MenuItem icon="🔑" label="Passwords and autofill" onClick={done(p.onOpenSettings)} /></MenuSection>{settings}</>
  }
  return (
    <>
      {modeSection}
      <MenuSection title="Working Space Name">
        {p.companies.map((c) => <MenuItem key={c.id} icon="🏢" label={c.name} active={c.id === p.activeCompany?.id} onClick={() => { p.onSelectCompany(c); p.close() }} testId={`menu-company-${c.id}`} />)}
        <div className="avatar-chips">
          <Chip icon="➕" label="+ New Working Space" onClick={() => { p.close(); p.onAddCompany() }} testId="menu-new-company" />
          {p.onOpenObservability ? <Chip icon="📊" label="Working Space Observability" onClick={done(p.onOpenObservability)} /> : null}
        </div>
      </MenuSection>
      <MenuSection title="Cards Type">
        <Segmented value={cardsMode} options={[
          { id: 'individual', icon: '👤', label: 'Individual Profile Cards', testId: 'menu-cards-individual', onClick: () => { setCardsMode('individual'); p.close() } },
          { id: 'hub', icon: '🧩', label: 'Profile Card Hub', testId: 'menu-cards-hub', onClick: () => { setCardsMode('hub'); p.close() } }
        ]} />
      </MenuSection>
      <MenuSection title="Profile">
        <MenuItem icon="👤" label={profileName} active testId="menu-current-profile" onClick={() => undefined} />
        <div className="avatar-chips">
          {p.onOpenAddProfile ? <Chip icon="➕" label="+ Profile" onClick={done(p.onOpenAddProfile)} testId="menu-add-profile" /> : null}
          {p.onObserver ? <Chip icon="🔭" label="Observer" onClick={done(p.onObserver)} testId="menu-observer" /> : null}
          <Chip icon="👥" label="Profiles Hub" onClick={done(p.onOpenProfilesHub ?? p.onOpenSettings)} testId="menu-profiles-hub" />
          <Chip icon="✏️" label="Customise profile" onClick={done(p.onOpenSettings)} />
          <Chip icon="🔑" label="Passwords and autofill" onClick={done(p.onOpenSettings)} />
        </div>
      </MenuSection>
      <MenuSection title="Card">
        <div className="avatar-card-list">{cards.map((c) => <MenuItem key={c.id} icon="📁" label={c.name} active={c.id === p.activeProjectId} onClick={() => { p.close(); p.onSelectProject?.(c.id) }} testId={`menu-card-${c.id}`} />)}</div>
        <NewCardList onNewFreelancer={p.onNewProject} close={p.close} />
      </MenuSection>
      {settings}
    </>
  )
}
