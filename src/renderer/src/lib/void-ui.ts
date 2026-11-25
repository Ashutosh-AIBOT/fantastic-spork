import { create } from 'zustand'
import { useCosmosInfo } from './cosmos-info'
import { useCountryUi } from './country-ui'
import { useObserverUi } from './observer-ui'

export const VOIDS = [
  { id: 'v1', name: 'Void 01', note: 'our universe', ready: true },
  { id: 'v2', name: 'Void 02', note: 'coming soon', ready: false },
  { id: 'v3', name: 'Void 03', note: 'coming soon', ready: false }
] as const

const VOID_KEY = 'cosmic:void-current'
function readVoid(): string {
  try {
    return localStorage.getItem(VOID_KEY) || 'v1'
  } catch {
    return 'v1'
  }
}

/** The Void dropdown: `open` is the Absolute Void page shown in the app (the top bar then shows only the Void dropdown), `current` is the Void the cosmos below belongs to (Void 01 is our universe). */
export const useVoidUi = create<{
  open: boolean
  current: string
  show: () => void
  hide: () => void
  pick: (id: string, forceReady?: boolean) => void
}>((set) => ({
  open: false,
  current: readVoid(),
  show: () => {
    useCosmosInfo.getState().close()
    useCountryUi.getState().close()
    useObserverUi.getState().hide()
    set({ open: true })
  },
  hide: () => set({ open: false }),
  pick: (id, forceReady = false) => {
    const builtIn = VOIDS.find((v) => v.id === id)
    if (forceReady || builtIn?.ready || !builtIn) {
      try {
        localStorage.setItem(VOID_KEY, id)
      } catch {
        /* ignore */
      }
      set({ open: false, current: id })
    }
  }
}))
