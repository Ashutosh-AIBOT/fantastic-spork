import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { Company } from '../../../../../shared/company-contract'
import { buildCompanyTree } from '../../../../../shared/company-tree'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import type { Profile } from '../../../../../shared/types'
import { PickerTree } from './PickerTree'

/** Stands in when no company exists yet, so profiles and cards of an older install still show. */
const NO_COMPANY: Company = { id: '_none', name: 'No company', createdAt: '', updatedAt: '' }

export interface CompanyPickerProps {
  companies: Company[]
  activeCompany: Company | null
  profiles: Profile[]
  activeProfile: Profile | null
  allProjects: DashboardProject[]
  activeProjectId: string | null
  activeProjectName: string | null
  onSelectCompany: (company: Company) => void
  onSelectProfile: (profile: Profile | null) => void
  onSelectProject: (projectId: string) => void
  onNewProject?: () => void
}

/** Second navbar button (Company mode): company, then profiles, then cards by type. Only calls the existing selection handlers. */
export function CompanyPicker(p: CompanyPickerProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const company = p.activeCompany ?? p.companies[0] ?? NO_COMPANY
  const companies = p.companies.length > 0 ? p.companies : [NO_COMPANY]
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const tree = useMemo(() => buildCompanyTree({ company, companies, profiles: p.profiles, projects: p.allProjects, query }), [company, p.companies, p.profiles, p.allProjects, query]) // eslint-disable-line react-hooks/exhaustive-deps
  const label = [company.name, p.activeProfile ? p.activeProfile.customName || p.activeProfile.displayName : 'All profiles', p.activeProjectName ?? 'Select card'].join(' › ')
  const pick = (fn: () => void) => (): void => { fn(); setOpen(false); setQuery('') }
  return (
    <div className="cosmic-navbar-selector-container" ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn company-picker-btn" aria-label="Company, profile and card picker" aria-expanded={open} data-testid="company-picker-btn" onClick={() => setOpen((o) => !o)} title={label}>
        <span className="cosmic-navbar-selector-icon">🏢</span>
        <span className="cosmic-navbar-selector-label">{label}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu company-picker-menu" role="menu">
          <input className="company-picker-search" type="search" placeholder="Search cards, profiles…" aria-label="Search cards and profiles" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
          {p.companies.length > 1 ? (
            <div className="company-picker-companies">
              {p.companies.map((c) => (
                <button key={c.id} type="button" role="menuitemradio" aria-checked={c.id === company.id} className={`cosmic-navbar-dropdown-item${c.id === company.id ? ' is-selected' : ''}`} onClick={() => p.onSelectCompany(c)}>
                  <span>🏢 {c.name}</span>{c.id === company.id ? <span className="cosmic-navbar-check">✓</span> : null}
                </button>
              ))}
            </div>
          ) : null}
          <PickerTree tree={tree} query={query} activeProfileId={p.activeProfile?.id ?? null} activeProjectId={p.activeProjectId}
            onProfile={(id) => p.onSelectProfile(id ? p.profiles.find((x) => x.id === id) ?? null : null)} onCard={(id) => pick(() => p.onSelectProject(id))()} />
          {p.onNewProject ? <button type="button" className="cosmic-navbar-dropdown-item company-picker-new" onClick={pick(() => p.onNewProject?.())}>+ New card</button> : null}
        </div>
      ) : null}
    </div>
  )
}
