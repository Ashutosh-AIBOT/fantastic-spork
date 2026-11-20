import { create } from 'zustand'
import type { InfoPage, InfoScope } from '../../../shared/cosmos-info'
import { useCountryUi } from './country-ui'
import { useObserverUi } from './observer-ui'
import { useVoidUi } from './void-ui'

interface CosmosInfoState {
  scope: InfoScope; page: InfoPage | null
  /** The dropdown that opened the page (1 Galaxy, 2 Spiral Arm, 3 Star System, 4 Planet, 6 People). The dropdowns after it are hidden while the page is open. */
  level: number
  open: (scope: InfoScope, page: InfoPage, level: number) => void
  close: () => void
}

/** Which information page is open full screen: About or Health of the universe, a galaxy, a spiral arm, a star system or a planet, opened from the Information section of the dropdown next to it. */
export const useCosmosInfo = create<CosmosInfoState>((set) => ({ scope: 'universe', page: null, level: 1, open: (scope, page, level) => { useCountryUi.getState().close(); useObserverUi.getState().hide(); useVoidUi.getState().hide(); set({ scope, page, level }) }, close: () => set({ page: null }) }))

/** The classes the top bar gets while a page is open (`is-info is-info-N`). Empty when no page is open. */
export function useInfoClass(): string {
  const { page, level } = useCosmosInfo(); const country = useCountryUi((s) => s.page); const observer = useObserverUi((s) => s.open); const voidOpen = useVoidUi((s) => s.open)
  if (voidOpen) return ' is-info is-info-0' // the Void page: only the Void dropdown stays
  if (page === null && country) return ' is-info is-info-9'
  if (page === null && observer) return ' is-info is-info-7' // the Observer page: the dropdowns up to Profile stay // a country (or world) page: the dropdowns up to the Domains dropdown stay, the Card dropdown goes
  return page === null ? '' : ` is-info is-info-${level}`
}
