import { create } from 'zustand'

interface AddPowerUi {
  /** The card whose Add Power page is open, or null. */
  projectId: string | null
  show: (projectId: string) => void
  hide: () => void
}

/** Any Add Power button opens the dedicated page for a card without passing props through the app. */
export const useAddPowerUi = create<AddPowerUi>((set) => ({ projectId: null, show: (projectId) => set({ projectId }), hide: () => set({ projectId: null }) }))
