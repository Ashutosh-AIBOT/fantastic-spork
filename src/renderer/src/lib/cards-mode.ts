import { create } from 'zustand'

export type CardsMode = 'individual' | 'hub'
const KEY = 'cosmic:cards-mode'

function read(): CardsMode {
  try { return localStorage.getItem(KEY) === 'hub' ? 'hub' : 'individual' } catch { return 'individual' }
}

interface CardsModeState { mode: CardsMode; setMode: (mode: CardsMode) => void }

/** Individual Profile Cards (today's screens) or Profile Card Hub (hub screens as the main page). Remembered between starts; first run is Individual. */
export const useCardsMode = create<CardsModeState>((set) => ({
  mode: read(),
  setMode: (mode) => {
    try { localStorage.setItem(KEY, mode) } catch { /* storage may be blocked; the choice then lasts for this run only */ }
    set({ mode })
  }
}))
