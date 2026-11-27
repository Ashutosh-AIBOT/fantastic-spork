import React from 'react'
import { BASE_CARD_LEVELS } from '../../../../../shared/card-levels'
import { getMergedCelestials, useCelestialStore } from '../../../lib/celestial-store'
import { useCosmos, useObservatory } from '../../../lib/cosmos'
import { useCosmosInfo } from '../../../lib/cosmos-info'
import { useNavChain } from '../../../lib/nav-chain'
import { useSpecialCardUi } from '../../../lib/special-card-ui'
import { Dropdown, DropdownCardHeader, DropdownItem, DropdownSection } from '../../dropdown'
import { useInfoShown } from './InfoSection'

/** D6 dropdown: shows the active L6 Celestial Body on its pill, L6 Card at top, and the single Observatory option below to reveal D7. */
export function CelestialBodyButton(): React.JSX.Element | null {
  const { system, planet } = useCosmos((s) => s.path)
  const observatoryOpen = useCosmos((s) => s.observatoryOpen)
  const entities = useCelestialStore((s) => s.entities)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const shown = useInfoShown(planet)
  const current = getMergedCelestials(system, entities).find((p) => p.id === planet)
  if (!current) return null

  const cardName =
    current.kind === 'star'
      ? `${current.name} Star Card`
      : current.kind === 'moon'
        ? `${current.name} Moon Card`
        : `${current.name} Card`

  return (
    <Dropdown
      testId="cosmos-celestial"
      ariaLabel="Celestial body selector"
      title={current.name}
      infoLevel={5}
      containerClass="cosmos-level"
      active
      icon={shown?.icon ?? current.icon ?? '🪐'}
      label={shown?.short ?? current.name}
    >
      {(close) => (
        <>
          <DropdownCardHeader
            testId="cosmos-card-open-planet" selected={specialKind === 'planet'} level="L6" icon={current.icon ?? '🪐'} name={cardName} type="Celestial Body card" accent={BASE_CARD_LEVELS.L6.accent}
            onOpen={() => {
              void window.api?.profiles?.setEmbedVisible?.(false)
              void window.api?.profiles?.clearCardSlackEmbed?.()
              useSpecialCardUi.getState().openPlanetCard('dashboard')
              close()
            }}
          />
          <DropdownSection title="Observatory" />
          <DropdownItem
            testId="cosmos-open-observatory"
            selected={observatoryOpen && specialKind !== 'planet'}
            onSelect={() => {
              // Opens D7 only: nothing below is chosen and no deeper card (Profile Home, a project) is shown.
              useCosmosInfo.getState().close()
              void window.api?.profiles?.setEmbedVisible?.(false)
              useNavChain.getState().reset()
              useCosmos.getState().setObservatoryOpen(true)
              useSpecialCardUi.getState().openPlaceCard(useObservatory.getState().view, 'overview')
              useNavChain.getState().setObservatoryCard(true)
              close()
            }}
          >
            🔭 Observatory
          </DropdownItem>
        </>
      )}
    </Dropdown>
  )
}
