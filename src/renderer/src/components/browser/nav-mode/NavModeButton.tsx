import React, { useEffect, useRef, useState } from 'react'
import { useNavMode, type NavMode } from '../../../lib/nav-mode'

const OPTIONS: Array<{ mode: NavMode; icon: string; label: string; hint: string }> = [
  { mode: 'home', icon: '🏡', label: 'Home', hint: 'A plain browser, nothing about working spaces' },
  { mode: 'company', icon: '🏙️', label: 'Working Space', hint: 'Your working spaces, profiles and cards' },
  { mode: 'companies', icon: '🏢', label: 'My Companies', hint: 'Your own companies, apart from working spaces' }
]

/** First button of the navbar: choose Home, Working Space or My Companies. */
export function NavModeButton(): React.JSX.Element {
  const { mode, setMode } = useNavMode()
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
  const current = OPTIONS.find((o) => o.mode === mode) ?? OPTIONS[1]
  return (
    <div className="cosmic-navbar-selector-container" data-info-level={7} ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn is-active" aria-label="Mode: Home, Working Space or My Companies" aria-expanded={open} data-testid="nav-mode-btn" onClick={() => setOpen((o) => !o)}>
        <span className="cosmic-navbar-selector-icon">{current.icon}</span>
        <span className="cosmic-navbar-selector-label">{current.label}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          {OPTIONS.map((o) => (
            <button key={o.mode} type="button" role="menuitemradio" aria-checked={o.mode === mode} className={`cosmic-navbar-dropdown-item${o.mode === mode ? ' is-selected' : ''}`}
              data-testid={`nav-mode-${o.mode}`} onClick={() => { setMode(o.mode); setOpen(false) }}>
              <span>{o.icon} {o.label} <small className="nav-mode-hint">{o.hint}</small></span>
              {o.mode === mode ? <span className="cosmic-navbar-check">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
