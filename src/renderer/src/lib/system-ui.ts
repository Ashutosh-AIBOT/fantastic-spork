import { create } from 'zustand'
import type { SystemCardInfo } from '../../../shared/system'

interface SystemUi {
  open: boolean; active: boolean; ws: number; card: SystemCardInfo | null
  show: () => void; hide: () => void; choose: () => void; setWs: (i: number) => void; setCard: (c: SystemCardInfo | null) => void
}

/** The System user chosen in the navbar (Domains-Lord now), its workspace and card. The page opens from the navbar dropdowns without passing props through the app. */
export const useSystemUi = create<SystemUi>((set) => ({
  open: false, active: false, ws: 0, card: null,
  show: () => set({ open: true }), hide: () => set({ open: false }),
  choose: () => set({ active: true }),
  setWs: (ws) => set({ ws, card: null, open: true }),
  setCard: (card) => set({ card, open: true })
}))
