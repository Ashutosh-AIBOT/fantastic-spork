import { create } from 'zustand'
import { useCosmosInfo } from './cosmos-info'
import { useCountryUi } from './country-ui'

/** Whether the Observer page is open in the app (not over it). Opened by choosing the Observer profile; Esc or choosing anything else returns. */
export const useObserverUi = create<{ open: boolean; show: () => void; hide: () => void }>((set) => ({
  open: false,
  show: () => { useCosmosInfo.getState().close(); useCountryUi.getState().close(); set({ open: true }) },
  hide: () => set({ open: false })
}))
