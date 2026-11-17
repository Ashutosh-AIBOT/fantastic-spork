import { create } from 'zustand'

interface SettingsIntent {
  /** A section of the project settings page to open next, e.g. 'powers' for Add Power. */
  section: string | null
  request: (section: string) => void
  consume: () => string | null
}

/** Lets any button open the project settings straight on one section, without passing props through the app. */
export const useSettingsIntent = create<SettingsIntent>((set, get) => ({
  section: null,
  request: (section) => set({ section }),
  consume: () => { const s = get().section; if (s) set({ section: null }); return s }
}))
