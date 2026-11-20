import { create } from 'zustand'

/** Which country page is open over the app: the dashboard (all the data of the country) or the second page (coming soon). */
export const useCountryUi = create<{ page: 'dashboard' | 'more' | null; open: (p: 'dashboard' | 'more') => void; close: () => void }>((set) => ({ page: null, open: (page) => set({ page }), close: () => set({ page: null }) }))
