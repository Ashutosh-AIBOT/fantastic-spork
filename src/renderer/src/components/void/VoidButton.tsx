import React from 'react'
import { DropdownItem, useDropdown } from '../dropdown'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { VOIDS, useVoidUi } from '../../lib/void-ui'
import { VoidMark } from './VoidMark'

/** The first dropdown of the top bar: The Void, Void Card, and the Void list (Void 01, 02, 03). */
export function VoidButton(): React.JSX.Element {
  const { open: pageOpen, current, show, pick } = useVoidUi()
  const { open, toggle, close, ref } = useDropdown()
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const cosmosLevel = useSpecialCardUi((s) => s.cosmosLevel)
  const label = pageOpen ? 'The Void' : (VOIDS.find((v) => v.id === current)?.name ?? 'Void 01')

  return (
    <div className="cosmic-navbar-selector-container void-slot" data-info-level={0} ref={ref}>
      <button type="button" className="void-orb" aria-label={`Void selector: ${label}`} aria-expanded={open} data-testid="void-btn" title={label} onClick={() => toggle()}><VoidMark size={30} /></button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          <DropdownItem radio={false} selected={pageOpen} testId="void-absolute" onSelect={() => { useSpecialCardUi.getState().closeSpecialCard(); show(); close() }}><VoidMark size={16} /> The Void <small style={{ opacity: 0.6 }}>· Absolute</small></DropdownItem>
          <DropdownItem
            radio={false}
            selected={specialKind === 'cosmos' && cosmosLevel === 'void'}
            testId="void-card-open"
            onSelect={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openCosmosCard('void', 'overview')
              close()
            }}
          >
            ◉ Void Card <small style={{ opacity: 0.6 }}>· All Voids & Universe</small>
          </DropdownItem>
          <DropdownItem
            radio={false}
            selected={specialKind === 'cosmos' && cosmosLevel === 'void_instance'}
            testId="void01-card-open"
            onSelect={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openCosmosCard('void_instance', 'overview')
              close()
            }}
          >
            ◉ Void 01 Card <small style={{ opacity: 0.6 }}>· Galaxies & Structure</small>
          </DropdownItem>
          <div className="cosmic-navbar-dropdown-header">Voids</div>
          {VOIDS.map((v) => (
            <DropdownItem key={v.id} selected={!pageOpen && v.id === current} disabled={!v.ready} testId={`void-${v.id}`} onSelect={() => { useSpecialCardUi.getState().closeSpecialCard(); pick(v.id); close() }}>◉ {v.name} <small style={{ opacity: 0.6 }}>· {v.note}</small></DropdownItem>
          ))}
        </div>
      ) : null}
    </div>
  )
}
