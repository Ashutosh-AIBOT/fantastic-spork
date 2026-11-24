import React, { useState } from 'react'
import { factsOf } from '../../../../../shared/planet-facts'
import { planetsOf } from '../../../../../shared/cosmos'
import { useCosmos, useCanLive, useObservatory, type ObservatoryView } from '../../../lib/cosmos'
import { switchTo, usePendingSwitch } from '../../../lib/switch'
import { useAgentPages } from '../../../lib/agent-pages'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { Dropdown, DropdownItem } from '../../dropdown'
import { ModalShell } from '../../../layout/ModalShell'
import { ComingSoon, PlanetStats } from './PlanetPages'

type Item = { id: ObservatoryView; icon: string; name: string }
const INFO: ReadonlyArray<Item> = [{ id: 'stats', icon: '📊', name: 'Planet Stats' }, { id: 'growth', icon: '📈', name: 'Planet Growth' }]
const PLACES: ReadonlyArray<Item> = [
  { id: 'people', icon: '👥', name: 'Earthly Being' },
  { id: 'system', icon: '🛰️', name: 'WorldEScrapers' },
  { id: 'xomni', icon: '🤖', name: 'XomniSystem' },
  { id: 'business', icon: '💼', name: 'EarthlyBusiness' },
  { id: 'voidplans', icon: '◉', name: 'Voids Plans' },
  { id: 'starbusiness', icon: '⭐', name: 'Star System Business' },
  { id: 'plans63', icon: '🗓️', name: '63 Years Plans' }
]
const PAGES: ReadonlyArray<Item> = [...INFO, ...PLACES]

/** Observatory dropdown: Information (Planet Card, Stats, Growth, Xomni) + 7 Places with dedicated Place Cards. */
export function Observatory(): React.JSX.Element | null {
  const { system, planet } = useCosmos((s) => s.path)
  const view = useObservatory((s) => s.view)
  const pending = usePendingSwitch((s) => s.view)
  const canLive = useCanLive()
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const specialPlace = useSpecialCardUi((s) => s.placeId)
  const xomni = useAgentPages((s) => s.xomni)?.scope === 'planet'
  const [page, setPage] = useState<ObservatoryView | null>(null)
  const current = planetsOf(system).find((p) => p.id === planet)
  if (!current) return null

  const active =
    specialKind === 'planet'
      ? { id: view, icon: '🪐', name: `${current.name} Card` }
      : specialKind === 'place'
        ? PLACES.find((p) => p.id === specialPlace) ?? PLACES[0]!
        : xomni
          ? { id: view, icon: '🤖', name: 'Planet Xomni' }
          : PAGES.find((p) => p.id === view) ?? PLACES[0]!

  const shown = PAGES.find((p) => p.id === page)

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
      selected={specialKind === 'place' ? specialPlace === p.id : p.id === view && !xomni && specialKind !== 'planet'}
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
            {shown.id === 'stats' ? <PlanetStats facts={factsOf(current.id)} /> : <ComingSoon />}
          </div>
        </ModalShell>
      ) : null}
    >
      {(close) => (
        <>
          <div className="cosmos-info-section" data-testid="observatory-information">
            <div className="cosmic-navbar-dropdown-header">Information</div>
            <DropdownItem
              testId="observatory-planet-card"
              selected={specialKind === 'planet'}
              onSelect={() => {
                void window.api?.profiles?.setEmbedVisible?.(false)
                void window.api?.profiles?.clearCardSlackEmbed?.()
                useSpecialCardUi.getState().openPlanetCard('dashboard')
                close()
              }}
            >
              🪐 {current.name} Card
            </DropdownItem>
            {INFO.map((p) => item(p, close))}
            <DropdownItem
              testId="observatory-planet-xomni"
              selected={xomni && specialKind !== 'planet'}
              onSelect={() => {
                useSpecialCardUi.getState().closeSpecialCard()
                useAgentPages.getState().openXomni('planet', planet)
                close()
              }}
            >
              🤖 Planet Xomni
            </DropdownItem>
          </div>
          <div className="cosmic-navbar-dropdown-header">{current.name}</div>
          <DropdownItem
            testId="observatory-place-card"
            selected={specialKind === 'place'}
            onSelect={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openPlaceCard(view, 'overview')
              close()
            }}
          >
            🗂️ Open Place Card
          </DropdownItem>
          {PLACES.map((p) => item(p, close))}
        </>
      )}
    </Dropdown>
  )
}
