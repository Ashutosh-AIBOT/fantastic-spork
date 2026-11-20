import { create } from 'zustand'
import { useCosmosInfo } from './cosmos-info'
import { useCountryUi } from './country-ui'
import { useObserverUi } from './observer-ui'

export const VOIDS = [{ id: 'v1', name: 'Void 01', note: 'our universe', ready: true }, { id: 'v2', name: 'Void 02', note: 'coming soon', ready: false }, { id: 'v3', name: 'Void 03', note: 'coming soon', ready: false }] as const

/** The Void dropdown: `open` is the Absolute Void page shown in the app (the top bar then shows only the Void dropdown), `current` is the Void the cosmos below belongs to (Void 01 is our universe). */
export const useVoidUi = create<{ open: boolean; current: string; show: () => void; hide: () => void; pick: (id: string) => void }>((set) => ({
  open: false, current: 'v1',
  show: () => { useCosmosInfo.getState().close(); useCountryUi.getState().close(); useObserverUi.getState().hide(); set({ open: true }) },
  hide: () => set({ open: false }),
  pick: (id) => { if (VOIDS.find((v) => v.id === id)?.ready) set({ open: false, current: id }) }
}))
