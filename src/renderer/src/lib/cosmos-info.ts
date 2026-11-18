import { create } from 'zustand'
import { UNIVERSE, type InfoPage, type InfoScope } from '../../../shared/cosmos-info'

interface CosmosInfoState { scope: InfoScope; page: InfoPage | null; open: (scope: InfoScope, page: InfoPage) => void; close: () => void }

/** Which information page is open full screen: about the universe (from the Galaxy dropdown) or about a galaxy (from the Spiral Arm dropdown), About or Health. */
export const useCosmosInfo = create<CosmosInfoState>((set) => ({ scope: UNIVERSE, page: null, open: (scope, page) => set({ scope, page }), close: () => set({ page: null }) }))

/** The classes the top bar gets while a page is open: it hides the dropdowns after the one that opened the page (1 = Galaxy kept, 2 = Galaxy and Spiral Arm kept). Empty when no page is open. */
export function useInfoClass(): string {
  const { scope, page } = useCosmosInfo()
  return page === null ? '' : ` is-info is-info-${scope === UNIVERSE ? 1 : 2}`
}
