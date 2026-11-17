import { create } from 'zustand'

export type NavMode = 'home' | 'company'
const KEY = 'cosmic:nav-mode'

function read(): NavMode {
  try { return localStorage.getItem(KEY) === 'home' ? 'home' : 'company' } catch { return 'company' }
}

interface NavModeState { mode: NavMode; setMode: (mode: NavMode) => void }

/** Home (a plain browser) or Company (cards, profiles, sidebars). Remembered between starts; first run is Company. */
export const useNavMode = create<NavModeState>((set) => ({
  mode: read(),
  setMode: (mode) => {
    try { localStorage.setItem(KEY, mode) } catch { /* storage may be blocked; the choice then lasts for this run only */ }
    set({ mode })
  }
}))
