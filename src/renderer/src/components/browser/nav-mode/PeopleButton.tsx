import { flagOf } from '../../../../../shared/countries'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useCosmos } from '../../../lib/cosmos'
import { usePeople, usePersonOn } from '../../../lib/people'
import { hasInfo } from '../../../../../shared/cosmos-info'
import { useCosmosInfo } from '../../../lib/cosmos-info'
import { CreateAccount } from './CreateAccount'
import { InfoSection, useInfoShown } from './InfoSection'

/** The People dropdown after Planet People: the people living on the chosen planet (tick = the active one) and Create account. Its label is the active person's name, never a made-up one. */
export function PeopleButton({ info }: { info?: string }): React.JSX.Element {
  const shown = useInfoShown(info ?? null)
  const planet = useCosmos((s) => s.path.planet)
  const everyone = usePeople((s) => s.people)
  const here = useMemo(() => everyone.filter((p) => p.planetId === planet), [everyone, planet])
  const setActive = usePeople((s) => s.setActive)
  const active = usePersonOn(planet)
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent): void => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div className="cosmic-navbar-selector-container" data-info-level={6} ref={ref}>
      <button type="button" className="cosmic-navbar-selector-btn is-active" aria-label="People selector" aria-expanded={open} data-testid="people-btn" title="People: the accounts living on this planet" onClick={() => setOpen((o) => !o)}>
        <span className="cosmic-navbar-selector-icon">{shown?.icon ?? '👤'}</span>
        <span className="cosmic-navbar-selector-label">{shown?.short ?? active?.name ?? 'Create account'}</span>
        <span className="cosmic-navbar-selector-arrow">▾</span>
      </button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          {info && hasInfo(info) ? <InfoSection scope={info} level={6} close={() => setOpen(false)} /> : null}
          <div className="cosmic-navbar-dropdown-header">People</div>
          {here.map((p) => (
            <button key={p.id} type="button" role="menuitemradio" aria-checked={p.id === active?.id} className={`cosmic-navbar-dropdown-item${p.id === active?.id ? ' is-selected' : ''}`} onClick={() => { useCosmosInfo.getState().close(); void setActive(p.id); setOpen(false) }}>
              <span>👤 {p.name}{p.country ? ` ${flagOf(p.country)}` : ''}</span>{p.id === active?.id ? <span className="cosmic-navbar-check">✓</span> : null}
            </button>
          ))}
          <button type="button" role="menuitem" data-testid="people-create" className="cosmic-navbar-dropdown-item" onClick={() => { setOpen(false); setCreating(true) }}><span>➕ Create account</span></button>
        </div>
      ) : null}
      {creating ? <CreateAccount onClose={() => setCreating(false)} /> : null}
    </div>
  )
}
