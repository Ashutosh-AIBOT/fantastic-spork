import React, { useEffect, useRef, useState } from 'react'
import { useCardsMode, type CardsMode } from '../../../lib/cards-mode'

const OPTIONS: Array<{ mode: CardsMode; icon: string; label: string; hint: string }> = [
  { mode: 'individual', icon: '🗂️', label: 'Individual Profile Cards', hint: 'One profile and its cards at a time' },
  { mode: 'hub', icon: '🧩', label: 'Profile Card Hub', hint: 'A hub connects cards of different profiles' }
]

/** Navbar button after the working space button (Working Space mode): choose Individual Profile Cards or Profile Card Hub. */
export function CardsModeButton(): React.JSX.Element {
  const { mode, setMode } = useCardsMode()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const current = OPTIONS.find((o) => o.mode === mode) ?? OPTIONS[0]
  return (
    <div className="cosmic-navbar-selector-container" data-info-level={7} ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn is-active" aria-label="Cards mode: Individual Profile Cards or Profile Card Hub" aria-expanded={open} data-testid="cards-mode-btn" onClick={() => setOpen((o) => !o)}>
        <span className="cosmic-navbar-selector-icon">{current.icon}</span>
        <span className="cosmic-navbar-selector-label">{current.label}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          {OPTIONS.map((o) => (
            <button key={o.mode} type="button" role="menuitemradio" aria-checked={o.mode === mode} className={`cosmic-navbar-dropdown-item${o.mode === mode ? ' is-selected' : ''}`}
              data-testid={`cards-mode-${o.mode}`} onClick={() => { setMode(o.mode); setOpen(false) }}>
              <span>{o.icon} {o.label} <small className="nav-mode-hint">{o.hint}</small></span>
              {o.mode === mode ? <span className="cosmic-navbar-check">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
