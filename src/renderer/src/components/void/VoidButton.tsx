import React, { useState } from 'react'
import { getMergedVoids, useCelestialStore } from '../../lib/celestial-store'
import { useCosmos } from '../../lib/cosmos'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { useVoidUi } from '../../lib/void-ui'
import { CreateCelestialModal } from '../browser/nav-mode'
import { Dropdown, DropdownItem } from '../dropdown'
import { VoidMark } from './VoidMark'

/** The first dropdown of the top bar (L1/L2): The Void (opens L1 Void Card), Void instances (L2), and + Create Void. */
export function VoidButton(): React.JSX.Element {
  const { open: pageOpen, current, hide, pick } = useVoidUi()
  const entities = useCelestialStore((s) => s.entities)
  const voids = getMergedVoids(entities)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const cosmosLevel = useSpecialCardUi((s) => s.cosmosLevel)
  const isVoidCardOpen = pageOpen || (specialKind === 'cosmos' && cosmosLevel === 'void')
  const label = isVoidCardOpen ? 'The Void' : (voids.find((v) => v.id === current)?.name ?? 'Void 01')
  const [creating, setCreating] = useState(false)

  const openVoidCard = (level: 'void' | 'void_instance'): void => {
    hide()
    void window.api?.profiles?.setEmbedVisible?.(false)
    void window.api?.profiles?.clearCardSlackEmbed?.()
    useSpecialCardUi.getState().openCosmosCard(level, 'overview')
  }

  return (
    <Dropdown
      testId="void-btn"
      ariaLabel={`Void selector: ${label}`}
      title={label}
      infoLevel={0}
      containerClass="void-slot"
      buttonClass="void-orb"
      icon={<VoidMark size={30} />}
      label=""
      noArrow
      after={
        creating ? (
          <CreateCelestialModal
            level="L2"
            parentId="void"
            parentName="The Void"
            onCreated={(id) => {
              useCosmos.getState().clear()
              pick(id, true)
            }}
            onClose={() => setCreating(false)}
          />
        ) : null
      }
    >
      {(close) => (
        <>
          <DropdownItem
            radio={false}
            selected={isVoidCardOpen}
            testId="void-absolute"
            onSelect={() => {
              openVoidCard('void')
              close()
            }}
          >
            <VoidMark size={16} /> The Void <small style={{ opacity: 0.6 }}>· Void Card</small>
          </DropdownItem>
          <div className="cosmic-navbar-dropdown-header">Voids</div>
          {voids.map((v) => (
            <DropdownItem
              key={v.id}
              selected={!isVoidCardOpen && v.id === current}
              disabled={!v.ready}
              testId={`void-${v.id}`}
              onSelect={() => {
                if (v.id !== current) {
                  useCosmos.getState().clear()
                }
                pick(v.id, v.ready)
                openVoidCard('void_instance')
                close()
              }}
            >
              ◉ {v.name} <small style={{ opacity: 0.6 }}>· {v.note}</small>
            </DropdownItem>
          ))}
          <div className="cosmic-navbar-dropdown-footer">
            <button
              type="button"
              role="menuitem"
              data-testid="void-create-l2"
              className="cosmic-navbar-dropdown-item cosmic-navbar-add-card"
              onClick={() => {
                close()
                setCreating(true)
              }}
            >
              <span>➕ Create Void (L2)</span>
            </button>
          </div>
        </>
      )}
    </Dropdown>
  )
}
