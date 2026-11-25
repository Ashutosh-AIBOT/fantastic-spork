import { create } from 'zustand'
import type { InfoPage, InfoScope } from '../../../shared/cosmos-info'
import { useCountryUi } from './country-ui'
import { useObserverUi } from './observer-ui'
import { useSpecialCardUi } from './special-card-ui'
import { useVoidUi } from './void-ui'

interface CosmosInfoState {
  scope: InfoScope
  page: InfoPage | null
  /** The dropdown that opened the page (1 Galaxy, 2 Spiral Arm, 3 Star System, 4 Planet, 6 People). The dropdowns after it are hidden while the page is open. */
  level: number
  open: (scope: InfoScope, page: InfoPage, level: number) => void
  close: () => void
}

/** Which information page is open full screen: About or Health of the universe, a galaxy, a spiral arm, a star system or a planet, opened from the Information section of the dropdown next to it. */
export const useCosmosInfo = create<CosmosInfoState>((set) => ({
  scope: 'universe',
  page: null,
  level: 1,
  open: (scope, page, level) => {
    useCountryUi.getState().close()
    useObserverUi.getState().hide()
    useVoidUi.getState().hide()
    set({ scope, page, level })
  },
  close: () => set({ page: null })
}))

/** The classes the top bar gets while a page or L1–L10 card is open (`is-info is-info-N`). Empty when no page is open. */
export function useInfoClass(): string {
  const { page, level } = useCosmosInfo()
  const country = useCountryUi((s) => s.page)
  const observer = useObserverUi((s) => s.open)
  const voidOpen = useVoidUi((s) => s.open)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const cosmosLevel = useSpecialCardUi((s) => s.cosmosLevel)

  if (voidOpen) return ' is-info is-info-0'
  if (page === null && specialKind) {
    if (specialKind === 'cosmos') {
      if (cosmosLevel === 'void') return ' is-info is-info-0'
      if (cosmosLevel === 'void_instance') return ' is-info is-info-1'
      if (cosmosLevel === 'galaxy') return ' is-info is-info-2'
      if (cosmosLevel === 'arm') return ' is-info is-info-3'
      return ' is-info is-info-4'
    }
    if (specialKind === 'planet') return ' is-info is-info-5'
    if (specialKind === 'place') return ' is-info is-info-7'
    if (specialKind === 'identity') return ' is-info is-info-8'
    if (specialKind === 'workspace') return ' is-info is-info-9'
    if (specialKind === 'profile') return ' is-info is-info-10'
  }
  if (page === null && country) return ' is-info is-info-10'
  if (page === null && observer) return ' is-info is-info-8'
  return page === null ? '' : ` is-info is-info-${level}`
}
