import React, { useMemo } from 'react'
import type { Company } from '../../../../../shared/company-contract'
import { profileKind } from '../../../../../shared/contracts/profiles'
import { useProfileStore } from '../../../hooks/useProfiles'
import { useNavMode } from '../../../lib/nav-mode'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { Dropdown, DropdownItem } from '../../dropdown'

/** D10 Workspace/Company dropdown: L9 Workspace Card at top (Overview + Xomni = Observer), followed by Profiles / Accounts (L10) and + New Profile below. */
export function CompanyButton({ companies, activeCompany, onSelectProfile, onOpenAddProfile }: { companies: Company[]; activeCompany: Company | null; onSelectCompany?: (company: Company) => void; onSelectProfile?: (profileId: string | null) => void; onCreateCompany?: (name: string) => Promise<void>; onOpenAddProfile?: () => void }): React.JSX.Element {
  const noun = useNavMode((s) => (s.mode === 'companies' ? 'Company' : 'Workspace'))
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const profiles = useProfileStore((s) => s.profiles)
  const activeProfileId = useProfileStore((s) => s.activeProfileId)
  const activateProfile = useProfileStore((s) => s.activateProfile)
  const current = activeCompany ?? companies[0] ?? null
  const cardLabel = `L9 · ${noun} Card${current ? `: ${current.name}` : ''}`
  const wsProfiles = useMemo(
    () => profiles.filter((p) => profileKind(p) !== 'observer' && (!current || p.companyId === current.id)),
    [profiles, current]
  )
  return (
    <Dropdown testId="company-btn" ariaLabel={`${noun} selector`} title="Workspace Card (L9) and Profiles (L10)" infoLevel={9} icon="🏢" label={current?.name ?? `No ${noun.toLowerCase()}`} active={Boolean(current)}>
      {(close) => (
        <>
          <DropdownItem
            radio={false}
            selected={specialKind === 'workspace'}
            testId="company-workspace-card-open"
            onSelect={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openWorkspaceCard('overview')
              close()
            }}
          >
            🏢 {cardLabel}
          </DropdownItem>
          <div className="cosmic-navbar-dropdown-header">Profiles / Accounts (L10)</div>
          {wsProfiles.length === 0 ? <div className="cosmic-navbar-dropdown-empty">No profiles in this workspace yet.</div> : null}
          {wsProfiles.map((p) => (
            <DropdownItem
              key={p.id}
              testId={`company-profile-${p.id}`}
              selected={p.id === activeProfileId && !specialKind}
              onSelect={() => {
                useSpecialCardUi.getState().closeSpecialCard()
                if (onSelectProfile) {
                  onSelectProfile(p.id)
                } else {
                  void activateProfile(p.id, { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight })
                }
                close()
              }}
            >
              🙂 {p.customName || p.displayName || p.id}
            </DropdownItem>
          ))}
          {onOpenAddProfile ? (
            <div className="cosmic-navbar-dropdown-footer">
              <button type="button" role="menuitem" className="cosmic-navbar-dropdown-item cosmic-navbar-add-card" data-testid="profile-add-btn" onClick={() => { close(); onOpenAddProfile() }}><span>➕ New Profile</span></button>
            </div>
          ) : null}
        </>
      )}
    </Dropdown>
  )
}
