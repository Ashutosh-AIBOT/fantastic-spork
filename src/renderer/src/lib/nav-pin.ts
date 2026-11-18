import { create } from 'zustand'

/** The three sizes of the top bar's dropdowns: small round icons, shrunk to fit the bar, or full size with their whole names. */
export type NavSize = 'compact' | 'fit' | 'full'
export const NAV_SIZES: readonly NavSize[] = ['compact', 'fit', 'full']
const KEY = 'cosmic:nav-size'
const OLD_KEY = 'cosmic:nav-pinned'

function read(): NavSize {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'compact' || v === 'fit' || v === 'full') return v
    return localStorage.getItem(OLD_KEY) === '1' ? 'fit' : 'compact'
  } catch { return 'compact' }
}

interface NavPinState { size: NavSize; cycle: () => void }

/** The next size after this one: compact → fit → full → compact. */
export const nextSize = (size: NavSize): NavSize => NAV_SIZES[(NAV_SIZES.indexOf(size) + 1) % NAV_SIZES.length]!

/** Each click of the pin button moves to the next size and wraps around. Remembered between starts. */
export const useNavPin = create<NavPinState>((set, get) => ({
  size: read(),
  cycle: () => {
    const size = nextSize(get().size)
    try { localStorage.setItem(KEY, size) } catch { /* storage may be blocked; the choice then lasts for this run only */ }
    set({ size })
  }
}))
