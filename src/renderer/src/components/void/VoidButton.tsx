import React, { useEffect, useRef, useState } from 'react'
import { VOIDS, useVoidUi } from '../../lib/void-ui'
import { VoidMark } from './VoidMark'

/** The first dropdown of the top bar. The Absolute entry (The Void) opens the one Void page; below it Void 01 (our universe, the default), Void 02 and Void 03 (coming soon). */
export function VoidButton(): React.JSX.Element {
  const { open: pageOpen, current, show, pick } = useVoidUi()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const label = pageOpen ? 'The Void' : (VOIDS.find((v) => v.id === current)?.name ?? 'Void 01')
  return (
    <div className="cosmic-navbar-selector-container" data-info-level={0} ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn is-active" aria-label="Void selector" aria-expanded={open} data-testid="void-btn" title="The Void" onClick={() => setOpen((o) => !o)}>
        <span className="cosmic-navbar-selector-icon"><VoidMark size={18} /></span>
        <span className="cosmic-navbar-selector-label">{label}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          <button type="button" role="menuitem" data-testid="void-absolute" className={`cosmic-navbar-dropdown-item${pageOpen ? ' is-selected' : ''}`} onClick={() => { show(); setOpen(false) }}>
            <span><VoidMark size={16} /> The Void <small style={{ opacity: 0.6 }}>· Absolute</small></span>{pageOpen ? <span className="cosmic-navbar-check">✓</span> : null}
          </button>
          <div className="cosmic-navbar-dropdown-header">Voids</div>
          {VOIDS.map((v) => (
            <button key={v.id} type="button" role="menuitemradio" aria-checked={!pageOpen && v.id === current} disabled={!v.ready} data-testid={`void-${v.id}`} className={`cosmic-navbar-dropdown-item${!pageOpen && v.id === current ? ' is-selected' : ''}`} onClick={() => { pick(v.id); setOpen(false) }}>
              <span>◉ {v.name} <small style={{ opacity: 0.6 }}>· {v.note}</small></span>{!pageOpen && v.id === current ? <span className="cosmic-navbar-check">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
