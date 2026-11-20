import React, { useEffect, useRef, useState } from 'react'
import { CONTINENTS, COUNTRIES, countryByCode, flagOf, type Continent } from '../../../../../shared/countries'
import { useCountryPick } from '../../../lib/country-pick'

/** Navbar button next to the Domains button: filter the card list by one of the 195 countries (or All Countries). Together with a domain it shows that domain's cards of that country. */
export function CountriesButton({ locked = false }: { locked?: boolean }): React.JSX.Element {
  const saved = useCountryPick()
  const chosen = locked ? undefined : countryByCode(saved.filter)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const want = q.trim().toLowerCase()
  const shown = COUNTRIES.filter((c) => !want || c.name.toLowerCase().includes(want) || c.code.toLowerCase() === want)
  const continents = (Object.keys(CONTINENTS) as Continent[]).filter((k) => shown.some((c) => c.continent === k))
  const choose = (code: string | null): void => { if (!locked) saved.setFilter(code); setOpen(false); setQ('') }
  return (
    <div className="cosmic-navbar-selector-container" ref={ref}>
      <button type="button" className={`cosmic-navbar-selector-btn${chosen ? ' is-active' : ''}`} aria-label="Country selector" aria-expanded={open} title="Show the cards of one country" data-testid="countries-btn" onClick={() => setOpen((o) => !o)}>
        <span className="cosmic-navbar-selector-icon">{chosen ? flagOf(chosen.code) : '🗺️'}</span>
        <span className="cosmic-navbar-selector-label">{chosen ? chosen.name : 'All Countries'}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu domains-menu" role="menu">
          <input className="domains-search" autoFocus placeholder={`Search ${COUNTRIES.length} countries or type a code`} disabled={locked} value={q} onChange={(e) => setQ(e.target.value)} data-testid="countries-search" />
          <div className="domains-list">
            <button type="button" className={`cosmic-navbar-dropdown-item${!chosen ? ' is-selected' : ''}`} onClick={() => choose(null)} data-testid="country-none"><span>🗺️ All Countries</span>{!chosen ? <span className="cosmic-navbar-check">✓</span> : null}</button>
            {continents.map((k) => (
              <div key={k}>
                <div className="cosmic-navbar-section-header">{CONTINENTS[k]}</div>
                {shown.filter((c) => c.continent === k).map((c) => (
                  <button key={c.code} type="button" className={`cosmic-navbar-dropdown-item${chosen?.code === c.code ? ' is-selected' : ''}`} onClick={() => choose(c.code)} data-testid={`country-${c.code}`}>
                    <span>{flagOf(c.code)} {c.name}</span>{chosen?.code === c.code ? <span className="cosmic-navbar-check">✓</span> : null}
                  </button>
                ))}
              </div>
            ))}
            {shown.length === 0 ? <div className="cosmic-navbar-dropdown-empty">No country matches</div> : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
