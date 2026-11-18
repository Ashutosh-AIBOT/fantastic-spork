import { create } from 'zustand'

const KEY = 'cosmic:nav-pinned'

function read(): boolean {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

interface NavPinState { pinned: boolean; toggle: () => void }

/** Pinned: the six navbar buttons stay open with their full names. Unpinned: they show a small icon and open while the mouse is over them. Remembered between starts. */
export const useNavPin = create<NavPinState>((set, get) => ({
  pinned: read(),
  toggle: () => {
    const pinned = !get().pinned
    try { localStorage.setItem(KEY, pinned ? '1' : '0') } catch { /* storage may be blocked; the choice then lasts for this run only */ }
    set({ pinned })
  }
}))
