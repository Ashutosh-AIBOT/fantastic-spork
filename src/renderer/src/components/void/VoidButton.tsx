import React from 'react'
import { DropdownItem, useDropdown } from '../dropdown'
import { VOIDS, useVoidUi } from '../../lib/void-ui'
import { VoidMark } from './VoidMark'

/** The first dropdown of the top bar, shown as the small round picture of the Void alone: no label, no button box, no outline. The Absolute entry (The Void) opens the one Void page; below it Void 01 (our universe, the default), Void 02 and Void 03 (coming soon). */
export function VoidButton(): React.JSX.Element {
  const { open: pageOpen, current, show, pick } = useVoidUi()
  const { open, toggle, close, ref } = useDropdown()
  const label = pageOpen ? 'The Void' : (VOIDS.find((v) => v.id === current)?.name ?? 'Void 01')
  return (
    <div className="cosmic-navbar-selector-container void-slot" data-info-level={0} ref={ref}>
      <button type="button" className="void-orb" aria-label={`Void selector: ${label}`} aria-expanded={open} data-testid="void-btn" title={label} onClick={() => toggle()}><VoidMark size={30} /></button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          <DropdownItem radio={false} selected={pageOpen} testId="void-absolute" onSelect={() => { show(); close() }}><VoidMark size={16} /> The Void <small style={{ opacity: 0.6 }}>· Absolute</small></DropdownItem>
          <div className="cosmic-navbar-dropdown-header">Voids</div>
          {VOIDS.map((v) => (
            <DropdownItem key={v.id} selected={!pageOpen && v.id === current} disabled={!v.ready} testId={`void-${v.id}`} onSelect={() => { pick(v.id); close() }}>◉ {v.name} <small style={{ opacity: 0.6 }}>· {v.note}</small></DropdownItem>
          ))}
        </div>
      ) : null}
    </div>
  )
}
