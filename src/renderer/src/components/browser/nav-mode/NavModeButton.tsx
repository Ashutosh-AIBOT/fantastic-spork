import React from 'react'
import { Dropdown, DropdownItem } from '../../dropdown'
import { useCosmos } from '../../../lib/cosmos'
import { useNavMode, type NavMode } from '../../../lib/nav-mode'
import { usePersonOn } from '../../../lib/people'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { switchTo, usePendingSwitch } from '../../../lib/switch'

const OPTIONS: Array<{ mode: NavMode; icon: string; label: string; hint: string }> = [
  { mode: 'home', icon: '🏡', label: 'Home', hint: 'A plain browser, nothing about working spaces' },
  { mode: 'company', icon: '🏙️', label: 'Working Space', hint: 'Your working spaces, profiles and cards' },
  { mode: 'companies', icon: '🏢', label: 'User Company', hint: 'Your own companies, apart from working spaces' }
]

/** First button of the navbar: Earthly Being Identity Card at top, followed by Home, Working Space, or User Company. */
export function NavModeButton(): React.JSX.Element {
  const mode = useNavMode((s) => s.mode)
  const pending = usePendingSwitch((s) => s.mode)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const planet = useCosmos((s) => s.path.planet)
  const personName = usePersonOn(planet)?.name ?? 'Identity'

  const current =
    specialKind === 'identity'
      ? { mode, icon: '🪐', label: `Earthly Being Identity: ${personName}`, hint: '' }
      : OPTIONS.find((o) => o.mode === mode) ?? OPTIONS[1]!

  const clearSpecial = (): void => {
    useSpecialCardUi.getState().closeSpecialCard()
  }

  return (
    <Dropdown testId="nav-mode-btn" ariaLabel="Mode: Home, Working Space or User Company" infoLevel={7} icon={current.icon} label={current.label}>
      {(close) => [
        <DropdownItem
          key="identity-card"
          testId="nav-mode-identity-card"
          selected={specialKind === 'identity'}
          onSelect={() => {
            void window.api?.profiles?.setEmbedVisible?.(false)
            void window.api?.profiles?.clearCardSlackEmbed?.()
            useSpecialCardUi.getState().openIdentityCard('overview')
            close()
          }}
        >
          🪐 Earthly Being Identity: {personName} <small className="nav-mode-hint">Home, all working spaces, companies & Observer Xomni</small>
        </DropdownItem>,
        ...OPTIONS.map((o) => (
          <DropdownItem
            key={o.mode}
            testId={`nav-mode-${o.mode}`}
            selected={o.mode === mode && !specialKind}
            pending={o.mode === pending}
            onSelect={() => {
              clearSpecial()
              void switchTo({ mode: o.mode })
              close()
            }}
          >
            {o.icon} {o.label} <small className="nav-mode-hint">{o.hint}</small>
          </DropdownItem>
        ))
      ]}
    </Dropdown>
  )
}
