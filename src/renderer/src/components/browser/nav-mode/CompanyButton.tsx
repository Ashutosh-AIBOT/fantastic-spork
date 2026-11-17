import React, { useEffect, useRef, useState } from 'react'
import type { Company } from '../../../../../shared/company-contract'

/** Second navbar button (Company mode): choose the company. The profile and card buttons then show that company's profiles and cards. */
export function CompanyButton({ companies, activeCompany, onSelectCompany }: { companies: Company[]; activeCompany: Company | null; onSelectCompany: (company: Company) => void }): React.JSX.Element {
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
  const current = activeCompany ?? companies[0] ?? null
  return (
    <div className="cosmic-navbar-selector-container" ref={ref}>
      <button type="button" className={`cosmic-navbar-selector-btn cosmic-company-selector-btn${current ? ' is-active' : ''}`} aria-label="Working Space selector" aria-expanded={open} data-testid="company-btn" title="Choose working space" onClick={() => setOpen((o) => !o)}>
        <span className="cosmic-navbar-selector-icon">🏢</span>
        <span className="cosmic-navbar-selector-label">{current?.name ?? 'No working space'}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          {companies.length === 0 ? <div className="cosmic-navbar-dropdown-empty">No working space yet. Create one from the account menu.</div> : null}
          {companies.map((c) => (
            <button key={c.id} type="button" role="menuitemradio" aria-checked={c.id === current?.id} className={`cosmic-navbar-dropdown-item${c.id === current?.id ? ' is-selected' : ''}`} onClick={() => { onSelectCompany(c); setOpen(false) }}>
              <span>🏢 {c.name}</span>{c.id === current?.id ? <span className="cosmic-navbar-check">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
