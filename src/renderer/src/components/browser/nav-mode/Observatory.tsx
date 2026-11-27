import React, { useState } from 'react'
import { getMergedCelestials, useCelestialStore } from '../../../lib/celestial-store'
import { useCosmos, useCanLive, useObservatory, type ObservatoryView } from '../../../lib/cosmos'
import { useNavChain } from '../../../lib/nav-chain'
import { switchTo, usePendingSwitch } from '../../../lib/switch'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { Dropdown, DropdownItem } from '../../dropdown'
import { ModalShell } from '../../../layout/ModalShell'
import { ComingSoon } from './PlanetPages'

type Item = { id: ObservatoryView; icon: string; name: string }
const PLACES: ReadonlyArray<Item> = [
  { id: 'people', icon: '👥', name: 'Earthly Being' },
  { id: 'voidplans', icon: '◉', name: 'Voids Plans' },
  { id: 'system', icon: '🛰️', name: 'WorldEScrapers' },
  { id: 'xomni', icon: '🤖', name: 'XomniSystem' },
  { id: 'business', icon: '💼', name: 'EarthlyBusiness' },
  { id: 'starbusiness', icon: '⭐', name: 'Star System Business' },
  { id: 'plans63', icon: '🗓️', name: '63 Years Plans' }
]

/** D7 Observatory dropdown: Observatory Places at top + 7 Places (L7). */
export function Observatory(): React.JSX.Element | null {
  const { system, planet } = useCosmos((s) => s.path)
  const view = useObservatory((s) => s.view)
  const pending = usePendingSwitch((s) => s.view)
  const canLive = useCanLive()
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const specialPlace = useSpecialCardUi((s) => s.placeId)
  const cardClicked = useNavChain((s) => s.observatoryCard)
  const placePicked = useNavChain((s) => s.depth >= 1)
  const [page, setPage] = useState<ObservatoryView | null>(null)
  const entities = useCelestialStore((s) => s.entities)
  const current = getMergedCelestials(system, entities).find((p) => p.id === planet)
  if (!current) return null

  const shown = PLACES.find((p) => p.id === page)

  const choose = (id: ObservatoryView): void => {
    if (id === 'xomni' || id === 'business' || id === 'starbusiness' || id === 'plans63') {
      void window.api?.profiles?.setEmbedVisible?.(false)
      void window.api?.profiles?.clearCardSlackEmbed?.()
      useSpecialCardUi.getState().openPlaceCard(id, 'overview')
      useNavChain.getState().setObservatoryCard(false)
      return
    }
    const hasPlaceStep = id === 'people' || id === 'voidplans' || id === 'system'
    const lives = hasPlaceStep && canLive
    void window.api?.profiles?.setEmbedVisible?.(false)
    if (hasPlaceStep) useNavChain.getState().reach('place') // D8 shows now (on Mars it explains why), nothing below it yet
    void switchTo({ view: id }, () => {
      setPage(lives ? null : id)
      // The picked place's own card, never a deeper one (Profile Home, a project).
      if (lives) useSpecialCardUi.getState().openPlaceCard(id, 'overview')
      else useSpecialCardUi.getState().closeSpecialCard()
    })
  }

  const item = (p: Item, close: () => void): React.JSX.Element => (
    <DropdownItem
      key={p.id}
      testId={`observatory-${p.id}`}
      selected={specialKind === 'place' && !cardClicked ? specialPlace === p.id : !cardClicked && placePicked && p.id === view && specialKind !== 'planet'}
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
      infoLevel={6}
      icon="🔭"
      label="Observatory"
      active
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
            testId="observatory-places-top"
            selected={specialKind === 'place' && cardClicked}
            onSelect={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openPlaceCard(view, 'overview')
              useNavChain.getState().setObservatoryCard(true)
              close()
            }}
          >
            🔭 Observatory Places
          </DropdownItem>
          <div className="cosmic-navbar-dropdown-header">Places (L7)</div>
          {PLACES.map((p) => item(p, close))}
        </>
      )}
    </Dropdown>
  )
}
