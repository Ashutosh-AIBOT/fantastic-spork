import React, { useState } from 'react'
import { getMergedCelestials, useCelestialStore } from '../../../lib/celestial-store'
import { useCosmos, useCanLive, useObservatory, type ObservatoryView } from '../../../lib/cosmos'
import { switchTo, usePendingSwitch } from '../../../lib/switch'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { Dropdown, DropdownItem } from '../../dropdown'
import { ModalShell } from '../../../layout/ModalShell'
import { ComingSoon } from './PlanetPages'

type Item = { id: ObservatoryView; icon: string; name: string }
const PLACES: ReadonlyArray<Item> = [
  { id: 'people', icon: '👥', name: 'Earthly Being' },
  { id: 'system', icon: '🛰️', name: 'WorldEScrapers' },
  { id: 'xomni', icon: '🤖', name: 'XomniSystem' },
  { id: 'business', icon: '💼', name: 'EarthlyBusiness' },
  { id: 'voidplans', icon: '◉', name: 'Voids Plans' },
  { id: 'starbusiness', icon: '⭐', name: 'Star System Business' },
  { id: 'plans63', icon: '🗓️', name: '63 Years Plans' }
]

/** Observatory dropdown: Planet Card + 7 Places with dedicated Place Cards. */
export function Observatory(): React.JSX.Element | null {
  const { system, planet } = useCosmos((s) => s.path)
  const view = useObservatory((s) => s.view)
  const pending = usePendingSwitch((s) => s.view)
  const canLive = useCanLive()
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const specialPlace = useSpecialCardUi((s) => s.placeId)
  const [page, setPage] = useState<ObservatoryView | null>(null)
  const entities = useCelestialStore((s) => s.entities)
  const current = getMergedCelestials(system, entities).find((p) => p.id === planet)
  if (!current) return null

  const kindLabel = current.kind === 'star' ? 'Star Card' : current.kind === 'moon' ? 'Moon Card' : 'Planet Card'
  const active =
    specialKind === 'planet'
      ? { id: view, icon: current.icon ?? '🪐', name: `${kindLabel}: ${current.name}` }
      : specialKind === 'place'
        ? PLACES.find((p) => p.id === specialPlace) ?? PLACES[0]!
        : PLACES.find((p) => p.id === view) ?? PLACES[0]!

  const shown = PLACES.find((p) => p.id === page)

  const choose = (id: ObservatoryView): void => {
    if (id === 'xomni' || id === 'business' || id === 'starbusiness' || id === 'plans63') {
      void window.api?.profiles?.setEmbedVisible?.(false)
      void window.api?.profiles?.clearCardSlackEmbed?.()
      useSpecialCardUi.getState().openPlaceCard(id, 'overview')
      return
    }
    useSpecialCardUi.getState().closeSpecialCard()
    void switchTo({ view: id }, () => setPage(((id === 'people' || id === 'voidplans' || id === 'system') && canLive) ? null : id))
  }

  const item = (p: Item, close: () => void): React.JSX.Element => (
    <DropdownItem
      key={p.id}
      testId={`observatory-${p.id}`}
      selected={specialKind === 'place' ? specialPlace === p.id : p.id === view && specialKind !== 'planet'}
      pending={p.id === pending}
      onSelect={() => {
        choose(p.id)
        close()
      }}
    >
      {p.icon} {p.name}
    </DropdownItem>
  )

  return (
    <Dropdown
      testId="observatory-btn"
      ariaLabel="Observatory selector"
      title={`Observatory: ${current.name}`}
      infoLevel={5}
      icon={active.icon}
      label={active.name}
      after={shown ? (
        <ModalShell title={shown.name} icon={shown.icon} subtitle={current.name} label={`${shown.name} of ${current.name}`} onClose={() => setPage(null)}>
          <div data-testid={`observatory-page-${shown.id}`} style={{ padding: '4px 8px' }}>
            <ComingSoon />
          </div>
        </ModalShell>
      ) : null}
    >
      {(close) => (
        <>
          <DropdownItem
            radio={false}
            testId="observatory-planet-card"
            selected={specialKind === 'planet'}
            onSelect={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openPlanetCard('dashboard')
              close()
            }}
          >
            {current.icon ?? '🪐'} {current.kind === 'star' ? 'Star Card' : current.kind === 'moon' ? 'Moon Card' : 'Planet Card'}: {current.name}
          </DropdownItem>
          <div className="cosmic-navbar-dropdown-header">{current.name}</div>
          {PLACES.map((p) => item(p, close))}
        </>
      )}
    </Dropdown>
  )
}
