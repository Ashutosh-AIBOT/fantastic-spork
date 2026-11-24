import React from 'react'
import { DropdownItem, useDropdown } from '../dropdown'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { VOIDS, useVoidUi } from '../../lib/void-ui'
import { VoidMark } from './VoidMark'

/** The first dropdown of the top bar: The Void (opens Void Card), Void 01 Card, and the Void list (Void 01, 02, 03). */
export function VoidButton(): React.JSX.Element {
  const { open: pageOpen, current, hide, pick } = useVoidUi()
  const { open, toggle, close, ref } = useDropdown()
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const cosmosLevel = useSpecialCardUi((s) => s.cosmosLevel)
  const isVoidCardOpen = pageOpen || (specialKind === 'cosmos' && cosmosLevel === 'void')
  const isVoid01Open = specialKind === 'cosmos' && cosmosLevel === 'void_instance'
  const label = isVoidCardOpen ? 'The Void' : (VOIDS.find((v) => v.id === current)?.name ?? 'Void 01')

  const openVoidCard = (level: 'void' | 'void_instance'): void => {
    hide()
    void window.api?.profiles?.setEmbedVisible?.(false)
    void window.api?.profiles?.clearCardSlackEmbed?.()
    useSpecialCardUi.getState().openCosmosCard(level, 'overview')
    close()
  }

  return (
    <div className="cosmic-navbar-selector-container void-slot" data-info-level={0} ref={ref}>
      <button type="button" className="void-orb" aria-label={`Void selector: ${label}`} aria-expanded={open} data-testid="void-btn" title={label} onClick={() => toggle()}><VoidMark size={30} /></button>
      {open ? (
        <div className="cosmic-navbar-dropdown-menu" role="menu">
          <DropdownItem radio={false} selected={isVoidCardOpen} testId="void-absolute" onSelect={() => openVoidCard('void')}>
            <VoidMark size={16} /> The Void <small style={{ opacity: 0.6 }}>· Void Card</small>
          </DropdownItem>
          <DropdownItem radio={false} selected={isVoid01Open} testId="void01-card-open" onSelect={() => openVoidCard('void_instance')}>
            ◉ Void 01 Card <small style={{ opacity: 0.6 }}>· Galaxies & Structure</small>
          </DropdownItem>
          <div className="cosmic-navbar-dropdown-header">Voids</div>
          {VOIDS.map((v) => (
            <DropdownItem key={v.id} selected={!isVoidCardOpen && v.id === current} disabled={!v.ready} testId={`void-${v.id}`} onSelect={() => { pick(v.id); openVoidCard('void_instance') }}>◉ {v.name} <small style={{ opacity: 0.6 }}>· {v.note}</small></DropdownItem>
          ))}
        </div>
      ) : null}
    </div>
  )
}
