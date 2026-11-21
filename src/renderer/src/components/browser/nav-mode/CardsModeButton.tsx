import React from 'react'
import { Dropdown, DropdownItem } from '../../dropdown'
import { useCardsMode, type CardsMode } from '../../../lib/cards-mode'

const OPTIONS: Array<{ mode: CardsMode; icon: string; label: string; hint: string }> = [
  { mode: 'individual', icon: '🗂️', label: 'Individual Profile Cards', hint: 'One profile and its cards at a time' },
  { mode: 'hub', icon: '🧩', label: 'Profile Card Hub', hint: 'A hub connects cards of different profiles' }
]

/** Navbar button after the working space button (Working Space mode): choose Individual Profile Cards or Profile Card Hub. */
export function CardsModeButton(): React.JSX.Element {
  const { mode, setMode } = useCardsMode()
  const current = OPTIONS.find((o) => o.mode === mode) ?? OPTIONS[0]!
  return (
    <Dropdown testId="cards-mode-btn" ariaLabel="Cards mode: Individual Profile Cards or Profile Card Hub" infoLevel={7} icon={current.icon} label={current.label}>
      {(close) => OPTIONS.map((o) => (
        <DropdownItem key={o.mode} testId={`cards-mode-${o.mode}`} selected={o.mode === mode} onSelect={() => { setMode(o.mode); close() }}>
          {o.icon} {o.label} <small className="nav-mode-hint">{o.hint}</small>
        </DropdownItem>
      ))}
    </Dropdown>
  )
}
