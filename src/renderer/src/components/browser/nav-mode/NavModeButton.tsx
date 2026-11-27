import React, { useState } from 'react'
import { BASE_CARD_LEVELS } from '../../../../../shared/card-levels'
import type { Company } from '../../../../../shared/company-contract'
import { SYSTEM_USERS } from '../../../../../shared/system'
import { Dropdown, DropdownCardHeader, DropdownItem, DropdownSection } from '../../dropdown'
import { useActiveCompanyId } from '../../../lib/active-company'
import { useCompaniesList } from '../../../lib/card-data'
import { useCosmos, useObservatory } from '../../../lib/cosmos'
import { useNavChain } from '../../../lib/nav-chain'
import type { NavMode } from '../../../lib/nav-mode'
import { usePersonOn } from '../../../lib/people'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { switchTo } from '../../../lib/switch'
import { useWorld } from '../../../lib/world'
import { NewWorkspaceWindow } from './NewWorkspaceWindow'

/** Workspaces are ids of your own; companies (My Companies) are the `vp-mc-` ones. */
export const isCompanyId = (id: string): boolean => id.startsWith('vp-mc-')

/** D9 navbar button: active Identity (L8) on its pill, L8 Identity Card at top, then Workspaces (L9) and Companies (L9) as two sections, + Create Workspace below. */
export function NavModeButton({
  companies: companiesProp,
  onSelectCompany,
  onCreateCompany
}: {
  companies?: Company[]
  onSelectCompany?: (company: Company) => void
  onCreateCompany?: (name: string) => Promise<void>
}): React.JSX.Element {
  const activeCompanyId = useActiveCompanyId((s) => s.id)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const planet = useCosmos((s) => s.path.planet)
  const obsView = useObservatory((s) => s.view)
  const isVoidPlans = obsView === 'voidplans'
  const isSystem = obsView === 'system'
  const chosenSys = useWorld((s) => s.user)
  const sysUser = SYSTEM_USERS.find((u) => u.id === chosenSys) ?? SYSTEM_USERS[0]!
  const personName = usePersonOn(planet)?.name ?? (isVoidPlans ? 'System-Controlled' : 'Identity')
  const { companies: storeCompanies } = useCompaniesList()
  const companies = storeCompanies.length > 0 ? storeCompanies : (companiesProp ?? [])
  const [creating, setCreating] = useState(false)
  const spacePicked = useNavChain((s) => s.depth >= 3)
  const workspaces = companies.filter((c) => !isCompanyId(c.id))
  const ownedCompanies = companies.filter((c) => isCompanyId(c.id))

  const current = isSystem
    ? { icon: sysUser.icon, label: sysUser.name }
    : isVoidPlans
      ? { icon: '◉', label: personName }
      : { icon: '🪐', label: personName }

  const handleCreate = async (name: string): Promise<void> => {
    if (onCreateCompany) {
      await onCreateCompany(name)
      return
    }
    const created = await window.api?.company?.create?.(name)
    if (created && typeof created === 'object' && 'id' in created) {
      useActiveCompanyId.setState({ id: (created as { id: string }).id })
    }
  }

  return (
    <Dropdown
      testId="nav-mode-btn"
      ariaLabel="Identity and Workspace selector"
      infoLevel={8}
      active
      icon={current.icon}
      label={current.label}
      after={creating ? <NewWorkspaceWindow noun="Workspace" onCreate={handleCreate} onClose={() => setCreating(false)} /> : null}
    >
      {(close) => (
        <>
          <DropdownCardHeader
            testId="nav-mode-identity-card" selected={specialKind === 'identity'} level="L8" icon={current.icon} name={current.label} type="Identity card" accent={BASE_CARD_LEVELS.L8.accent}
            onOpen={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openIdentityCard('overview')
              close()
            }}
          />
          {([['Workspaces', workspaces, '🏙️', 'No workspaces yet.'], ['Companies', ownedCompanies, '🏢', 'No companies yet.']] as const).map(([title, list, icon, empty]) => (
            <React.Fragment key={title}>
              <DropdownSection title={title} count={list.length} />
              {list.length === 0 ? <div className="cosmic-navbar-dropdown-empty" data-testid={`nav-mode-empty-${title.toLowerCase()}`}>{empty}</div> : null}
              {list.map((ws) => (
                <DropdownItem
                  key={ws.id}
                  testId={`nav-mode-workspace-${ws.id}`}
                  selected={ws.id === activeCompanyId && spacePicked && specialKind !== 'identity'}
                  onSelect={() => {
                    // The picked workspace or company: D10 shows and its own card opens (not a profile or project card).
                    void window.api?.profiles?.setEmbedVisible?.(false)
                    useNavChain.getState().reach('space')
                    const targetMode: NavMode = isCompanyId(ws.id) ? 'companies' : 'company'
                    void switchTo({ mode: targetMode }, () => {
                      useActiveCompanyId.setState({ id: ws.id })
                      if (onSelectCompany) {
                        const matched = companiesProp?.find((c) => c.id === ws.id)
                        onSelectCompany(matched ?? { id: ws.id, name: ws.name, createdAt: '', updatedAt: '' })
                      }
                      useSpecialCardUi.getState().openWorkspaceCard('overview')
                    })
                    close()
                  }}
                >
                  {icon} {ws.name}
                </DropdownItem>
              ))}
            </React.Fragment>
          ))}
          <div className="cosmic-navbar-dropdown-footer">
            <button
              type="button"
              role="menuitem"
              data-testid="nav-mode-create-workspace"
              className="cosmic-navbar-dropdown-item cosmic-navbar-add-card"
              onClick={() => {
                close()
                setCreating(true)
              }}
            >
              <span>➕ Create Workspace</span>
            </button>
          </div>
        </>
      )}
    </Dropdown>
  )
}
