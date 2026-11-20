import { create } from 'zustand'

/** Which domain page is open over the app: About (all about the chosen domain, or all domains) or More (coming soon). */
export const useDomainUi = create<{ page: 'about' | 'more' | null; open: (p: 'about' | 'more') => void; close: () => void }>((set) => ({ page: null, open: (page) => set({ page }), close: () => set({ page: null }) }))
