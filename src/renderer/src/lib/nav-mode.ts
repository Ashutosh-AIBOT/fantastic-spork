import { create } from 'zustand'

/** `company` is the Working Space; `companies` is My Companies: the same screens with companies of their own, kept apart from the working spaces. */
export type NavMode = 'home' | 'company' | 'companies'
const KEY = 'cosmic:nav-mode'

function read(): NavMode {
  try { const v = localStorage.getItem(KEY); return v === 'home' || v === 'companies' ? v : 'company' } catch { return 'company' }
}

interface NavModeState { mode: NavMode; setMode: (mode: NavMode) => void }

/** Home (a plain browser), Working Space or My Companies (cards, profiles, sidebars). Remembered between starts; first run is Working Space. */
export const useNavMode = create<NavModeState>((set) => ({
  mode: read(),
  setMode: (mode) => {
    try { localStorage.setItem(KEY, mode) } catch { /* storage may be blocked; the choice then lasts for this run only */ }
    set({ mode })
  }
}))
