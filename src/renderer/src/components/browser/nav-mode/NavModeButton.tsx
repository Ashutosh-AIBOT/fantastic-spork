import React from 'react'
import { Dropdown, DropdownItem } from '../../dropdown'
import { useActiveCompanyId } from '../../../lib/active-company'
import { useAgentPages } from '../../../lib/agent-pages'
import { useNavMode, type NavMode } from '../../../lib/nav-mode'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { switchTo, usePendingSwitch } from '../../../lib/switch'

const OPTIONS: Array<{ mode: NavMode; icon: string; label: string; hint: string }> = [
  { mode: 'home', icon: '🏡', label: 'Home', hint: 'A plain browser, nothing about working spaces' },
  { mode: 'company', icon: '🏙️', label: 'Working Space', hint: 'Your working spaces, profiles and cards' },
  { mode: 'companies', icon: '🏢', label: 'User Company', hint: 'Your own companies, apart from working spaces' }
]

/** First button of the navbar: choose Home, Working Space, User Company, Workspace Card, Identity Card, or Observer Xomni. */
export function NavModeButton(): React.JSX.Element {
  const mode = useNavMode((s) => s.mode)
  const pending = usePendingSwitch((s) => s.mode)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const observerXomni = useAgentPages((s) => s.xomni)?.scope === 'workspace'

  const current =
    specialKind === 'workspace'
      ? { mode, icon: '🗂️', label: 'Workspace Card', hint: '' }
      : specialKind === 'identity'
        ? { mode, icon: '🪐', label: 'Identity Card', hint: '' }
        : observerXomni
          ? { mode, icon: '🤖', label: 'Observer Xomni', hint: '' }
          : OPTIONS.find((o) => o.mode === mode) ?? OPTIONS[1]!

  const clearSpecial = (): void => {
    useSpecialCardUi.getState().closeSpecialCard()
  }

  return (
    <Dropdown testId="nav-mode-btn" ariaLabel="Mode: Home, Working Space or User Company" infoLevel={7} icon={current.icon} label={current.label}>
      {(close) => [
        ...OPTIONS.map((o) => (
          <DropdownItem
            key={o.mode}
            testId={`nav-mode-${o.mode}`}
            selected={o.mode === mode && !observerXomni && !specialKind}
            pending={o.mode === pending}
            onSelect={() => {
              clearSpecial()
              void switchTo({ mode: o.mode })
              close()
            }}
          >
            {o.icon} {o.label} <small className="nav-mode-hint">{o.hint}</small>
          </DropdownItem>
        )),
        <DropdownItem
          key="workspace-card"
          testId="nav-mode-workspace-card"
          selected={specialKind === 'workspace'}
          onSelect={() => {
            void window.api?.profiles?.setEmbedVisible?.(false)
            void window.api?.profiles?.clearCardSlackEmbed?.()
            useSpecialCardUi.getState().openWorkspaceCard('overview')
            close()
          }}
        >
          🗂️ Workspace Card <small className="nav-mode-hint">All profiles and cards inside the active workspace</small>
        </DropdownItem>,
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
          🪐 Identity Card <small className="nav-mode-hint">Home, all working spaces, companies & Observer Xomni</small>
        </DropdownItem>,
        <DropdownItem
          key="xomni"
          testId="nav-mode-xomni"
          selected={observerXomni && !specialKind}
          onSelect={() => {
            clearSpecial()
            useAgentPages.getState().openXomni('workspace', useActiveCompanyId.getState().id ?? '')
            close()
          }}
        >
          🤖 Observer Xomni <small className="nav-mode-hint">One AI for every workspace and its profiles and cards</small>
        </DropdownItem>
      ]}
    </Dropdown>
  )
}
