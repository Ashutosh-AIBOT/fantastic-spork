import React, { useEffect, useRef, useState } from 'react'
import { KNOWLEDGE_DOMAINS, domainByNumber } from '../../../../../shared/knowledge-domains'
import { useDomainPick } from '../../../lib/domain-pick'
import { useCountryPick } from '../../../lib/country-pick'
import { useCountryUi } from '../../../lib/country-ui'
import { countryByCode, flagOf, WORLD } from '../../../../../shared/countries'
import { InfoButtons } from './InfoButtons'

/** Navbar button between the profile and the card buttons: filter the card list by one of the 101 knowledge domains (or All Domains). */
export function DomainsButton({ locked = false }: { locked?: boolean }): React.JSX.Element {
  const saved = useDomainPick()
  const countryFilter = useCountryPick((s) => s.filter); const place = locked ? undefined : countryByCode(countryFilter) // the country (or the whole world) chosen in the dropdown before this one
  const chosen = locked ? undefined : domainByNumber(saved.filter)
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
  const shown = locked ? [] : KNOWLEDGE_DOMAINS.filter((d) => !want || d.name.toLowerCase().includes(want) || d.group.toLowerCase().includes(want) || String(d.n) === want)
  const groups = [...new Set(shown.map((d) => d.group))]
  const countryPage = useCountryUi((s) => s.page)
  const choose = (n: number | null): void => { if (!locked) saved.setFilter(n); useCountryUi.getState().close(); setOpen(false); setQ('') }
  return (
    <div className="cosmic-navbar-selector-container" data-info-level={8} ref={ref}>
      <button type="button" className={`cosmic-navbar-selector-btn${chosen ? ' is-active' : ''}`} aria-label="Domain selector" aria-expanded={open} title="Show the cards of one knowledge domain" data-testid="domains-btn" onClick={() => setOpen((o) => !o)}>
        <span className="cosmic-navbar-selector-icon">{countryPage ? (place ? flagOf(place.code) : WORLD.flag) : '🌍'}</span>
        <span className="cosmic-navbar-selector-label">{countryPage ? `${place?.name ?? WORLD.name} · ${countryPage === 'dashboard' ? 'About' : 'More'}` : chosen ? chosen.name : 'All Domains'}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu domains-menu" role="menu">
          <InfoButtons scope="country" items={[{ id: 'about', icon: place ? flagOf(place.code) : WORLD.flag, label: `${place?.name ?? WORLD.name} · About`, onClick: () => { setOpen(false); useCountryUi.getState().open('dashboard') } }, { id: 'more', icon: '➕', label: `${place?.name ?? WORLD.name} · More`, onClick: () => { setOpen(false); useCountryUi.getState().open('more') } }]} />
          <input className="domains-search" autoFocus placeholder={`Search ${KNOWLEDGE_DOMAINS.length} domains or type a number`} disabled={locked} value={q} onChange={(e) => setQ(e.target.value)} data-testid="domains-search" />
          <div className="domains-list">
            <button type="button" className={`cosmic-navbar-dropdown-item${!chosen ? ' is-selected' : ''}`} onClick={() => choose(null)} data-testid="domain-none"><span>All Domains</span>{!chosen ? <span className="cosmic-navbar-check">✓</span> : null}</button>
            {groups.map((g) => (
              <div key={g}>
                <div className="cosmic-navbar-section-header">{g}</div>
                {shown.filter((d) => d.group === g).map((d) => (
                  <button key={d.n} type="button" className={`cosmic-navbar-dropdown-item${chosen?.n === d.n ? ' is-selected' : ''}`} onClick={() => choose(d.n)} data-testid={`domain-${d.n}`}>
                    <span><small className="nav-mode-hint domain-no">{d.n}</small> {d.name}</span>
                    {chosen?.n === d.n ? <span className="cosmic-navbar-check">✓</span> : null}
                  </button>
                ))}
              </div>
            ))}
            {locked ? <div className="cosmic-navbar-dropdown-empty">Domains filter the cards of an Independent profile</div> : shown.length === 0 ? <div className="cosmic-navbar-dropdown-empty">No domain matches</div> : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
