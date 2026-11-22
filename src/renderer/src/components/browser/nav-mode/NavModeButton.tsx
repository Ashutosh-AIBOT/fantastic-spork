import React from 'react'
import { Dropdown, DropdownItem } from '../../dropdown'
import { useActiveCompanyId } from '../../../lib/active-company'
import { useAgentPages } from '../../../lib/agent-pages'
import { useNavMode, type NavMode } from '../../../lib/nav-mode'
import { switchTo, usePendingSwitch } from '../../../lib/switch'

const OPTIONS: Array<{ mode: NavMode; icon: string; label: string; hint: string }> = [
  { mode: 'home', icon: '🏡', label: 'Home', hint: 'A plain browser, nothing about working spaces' },
  { mode: 'company', icon: '🏙️', label: 'Working Space', hint: 'Your working spaces, profiles and cards' },
  { mode: 'companies', icon: '🏢', label: 'User Company', hint: 'Your own companies, apart from working spaces' }
]

/** First button of the navbar: choose Home, Working Space or User Company. The choice shows only when its data is ready (see `switchTo`). */
export function NavModeButton(): React.JSX.Element {
  const mode = useNavMode((s) => s.mode)
  const pending = usePendingSwitch((s) => s.mode)
  const observerXomni = useAgentPages((s) => s.xomni)?.scope === 'workspace' // Observer Xomni is open: it is the chosen item
  const current = observerXomni ? { mode, icon: '🤖', label: 'Observer Xomni', hint: '' } : OPTIONS.find((o) => o.mode === mode) ?? OPTIONS[1]!
  return (
    <Dropdown testId="nav-mode-btn" ariaLabel="Mode: Home, Working Space or User Company" infoLevel={7} icon={current.icon} label={current.label}>
      {(close) => [...OPTIONS.map((o) => (
        <DropdownItem key={o.mode} testId={`nav-mode-${o.mode}`} selected={o.mode === mode && !observerXomni} pending={o.mode === pending} onSelect={() => { void switchTo({ mode: o.mode }); close() }}>
          {o.icon} {o.label} <small className="nav-mode-hint">{o.hint}</small>
        </DropdownItem>
      )),
        <DropdownItem key="xomni" testId="nav-mode-xomni" selected={observerXomni} onSelect={() => { useAgentPages.getState().openXomni('workspace', useActiveCompanyId.getState().id ?? ''); close() }}>
          🤖 Observer Xomni <small className="nav-mode-hint">One AI for every workspace and its profiles and cards</small>
        </DropdownItem>]}
    </Dropdown>
  )
}
