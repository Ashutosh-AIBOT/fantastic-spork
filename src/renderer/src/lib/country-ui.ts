import { create } from 'zustand'
import { useCosmosInfo } from './cosmos-info'
import { useObserverUi } from './observer-ui'
import { useVoidUi } from './void-ui'

/** Which country page is open in the app (not over it): the dashboard of the chosen country, or of the whole world, or the second page (coming soon). Opened from the Information section of the Domains dropdown. */
export const useCountryUi = create<{ page: 'dashboard' | 'more' | null; open: (p: 'dashboard' | 'more') => void; close: () => void }>((set) => ({
  page: null,
  open: (page) => { useCosmosInfo.getState().close(); useObserverUi.getState().hide(); useVoidUi.getState().hide(); set({ page }) },
  close: () => set({ page: null })
}))
