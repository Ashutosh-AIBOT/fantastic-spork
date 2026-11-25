import React, { useMemo, useState } from 'react'
import type { Company } from '../../../../../shared/company-contract'
import { profileKind } from '../../../../../shared/contracts/profiles'
import { useProfileStore } from '../../../hooks/useProfiles'
import { useNavMode } from '../../../lib/nav-mode'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { Dropdown, DropdownItem } from '../../dropdown'
import { NewWorkspaceWindow } from './NewWorkspaceWindow'

/** Workspace/Company dropdown: single Workspace Card button at top, followed by Profile section for this workspace (excluding Observer, which lives inside Workspace Card). */
export function CompanyButton({ companies, activeCompany, onSelectProfile, onCreateCompany }: { companies: Company[]; activeCompany: Company | null; onSelectCompany?: (company: Company) => void; onSelectProfile?: (profileId: string | null) => void; onCreateCompany?: (name: string) => Promise<void> }): React.JSX.Element {
  const noun = useNavMode((s) => (s.mode === 'companies' ? 'Company' : 'Working Space'))
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const profiles = useProfileStore((s) => s.profiles)
  const activeProfileId = useProfileStore((s) => s.activeProfileId)
  const activateProfile = useProfileStore((s) => s.activateProfile)
  const [creating, setCreating] = useState(false)
  const current = activeCompany ?? companies[0] ?? null
  const cardLabel = `${noun === 'Company' ? 'Company Card' : 'Workspace Card'}${current ? `: ${current.name}` : ''}`
  const wsProfiles = useMemo(
    () => profiles.filter((p) => profileKind(p) !== 'observer' && (!current || p.companyId === current.id)),
    [profiles, current]
  )
  return (
    <Dropdown testId="company-btn" ariaLabel={`${noun} selector`} title="Workspace Card and Profiles" infoLevel={8} icon="🏢" label={current?.name ?? `No ${noun.toLowerCase()}`} active={Boolean(current)}
      after={creating && onCreateCompany ? <NewWorkspaceWindow noun={noun} onCreate={onCreateCompany} onClose={() => setCreating(false)} /> : null}>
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
            🗂️ {cardLabel}
          </DropdownItem>
          <div className="cosmic-navbar-dropdown-header">Profile</div>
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
              📁 {p.displayName || p.id}
            </DropdownItem>
          ))}
          {onCreateCompany ? (
            <div className="cosmic-navbar-dropdown-footer">
              <button type="button" role="menuitem" className="cosmic-navbar-dropdown-item cosmic-navbar-add-card" data-testid="company-add-btn" onClick={() => { close(); setCreating(true) }}><span>➕ New {noun}</span></button>
            </div>
          ) : null}
        </>
      )}
    </Dropdown>
  )
}
