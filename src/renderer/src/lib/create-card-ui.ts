import { create } from 'zustand'
import type { ProjectCardType } from '../../../shared/dashboard-contract'

interface CreateCardUi { type: ProjectCardType | null; open: (type: ProjectCardType) => void; close: () => void }

/** Any "+ new card" button opens the create-card window with that card type already chosen, without passing props through the app. */
export const useCreateCardUi = create<CreateCardUi>((set) => ({ type: null, open: (type) => set({ type }), close: () => set({ type: null }) }))
