import React from 'react'
import { Dropdown, DropdownItem } from '../../dropdown'
import { useActiveCompanyId } from '../../../lib/active-company'
import { useCompaniesList } from '../../../lib/card-data'
import { useCosmos, useObservatory } from '../../../lib/cosmos'
import { useNavMode, type NavMode } from '../../../lib/nav-mode'
import { usePersonOn } from '../../../lib/people'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { switchTo } from '../../../lib/switch'

const MODE_META: Record<NavMode, { icon: string; label: string }> = {
  home: { icon: '🏡', label: 'Home' },
  company: { icon: '🏙️', label: 'Working Space' },
  companies: { icon: '🏢', label: 'User Company' }
}

/** Navbar button: Earthly Being Identity Card at top, followed by the Workspace list for this identity. */
export function NavModeButton(): React.JSX.Element {
  const mode = useNavMode((s) => s.mode)
  const activeCompanyId = useActiveCompanyId((s) => s.id)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const planet = useCosmos((s) => s.path.planet)
  const isVoidPlans = useObservatory((s) => s.view) === 'voidplans'
  const identityPrefix = isVoidPlans ? 'Void Plans Identity' : 'Earthly Being Identity'
  const personName = usePersonOn(planet)?.name ?? 'Identity'
  const { companies } = useCompaniesList()

  const activeWs = companies.find((c) => c.id === activeCompanyId) ?? null
  const current =
    specialKind === 'identity'
      ? { icon: isVoidPlans ? '◉' : '🪐', label: `${identityPrefix}: ${personName}` }
      : activeWs
        ? { icon: '🏢', label: activeWs.name }
        : MODE_META[mode]

  return (
    <Dropdown testId="nav-mode-btn" ariaLabel="Identity and Workspace selector" infoLevel={7} icon={current.icon} label={current.label}>
      {(close) => (
        <>
          <DropdownItem
            testId="nav-mode-identity-card"
            selected={specialKind === 'identity'}
            onSelect={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openIdentityCard('overview')
              close()
            }}
          >
            {isVoidPlans ? '◉' : '🪐'} {identityPrefix}: {personName} <small className="nav-mode-hint">Home, all working spaces, companies & Observer Xomni</small>
          </DropdownItem>
          <div className="cosmic-navbar-dropdown-header">Workspace</div>
          {companies.length === 0 ? <div className="cosmic-navbar-dropdown-empty">No workspaces yet.</div> : null}
          {companies.map((ws) => (
            <DropdownItem
              key={ws.id}
              testId={`nav-mode-workspace-${ws.id}`}
              selected={ws.id === activeCompanyId && !specialKind}
              onSelect={() => {
                useSpecialCardUi.getState().closeSpecialCard()
                const targetMode: NavMode = ws.id.startsWith('vp-mc-') ? 'companies' : 'company'
                void switchTo({ mode: targetMode }, () => {
                  useActiveCompanyId.setState({ id: ws.id })
                })
                close()
              }}
            >
              🏢 {ws.name}
            </DropdownItem>
          ))}
        </>
      )}
    </Dropdown>
  )
}
