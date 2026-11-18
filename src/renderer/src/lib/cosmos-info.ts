import { create } from 'zustand'
import type { InfoPage } from '../../../shared/cosmos-info'

interface CosmosInfoState { page: InfoPage | null; open: (page: InfoPage) => void; close: () => void }

/** Which Universe page (About or Health) is open full screen. Opened from the Information section of the Galaxy dropdown. */
export const useCosmosInfo = create<CosmosInfoState>((set) => ({ page: null, open: (page) => set({ page }), close: () => set({ page: null }) }))
