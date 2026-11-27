import { create } from 'zustand'

/**
 * How far down the top bar the person has picked after opening Observatory (D7). A dropdown below shows only once
 * its parent row was clicked; picking at a step clears every step below it. Nothing is chosen for the person.
 *
 *   observatory → place (D8 Place: identities) → identity (D9: workspaces / companies) → space (D10: profiles) → profile (D11: Profile Home, project cards)
 */
export const NAV_STEPS = ['observatory', 'place', 'identity', 'space', 'profile'] as const
export type NavStep = (typeof NAV_STEPS)[number]

const KEY = 'cosmic:nav-chain'
const depthOf = (s: NavStep): number => NAV_STEPS.indexOf(s)

function readDepth(): number {
  try {
    const v = localStorage.getItem(KEY)
    if (v !== null) { const n = Number(v); if (Number.isInteger(n) && n >= 0 && n < NAV_STEPS.length) return n }
    // First start with this store: keep a bar that was already open as it was.
    return localStorage.getItem('cosmic:observatory-open') === '1' ? NAV_STEPS.length - 1 : 0
  } catch {
    return 0
  }
}

interface NavChainState {
  /** Index into NAV_STEPS of the deepest step picked. */
  depth: number
  /** The Observatory card button (not a place row) was the last click in D7, so the ✓ goes on that button. */
  observatoryCard: boolean
  /** Records a pick at `step`: it becomes the deepest, every step below is cleared. */
  reach: (step: NavStep) => void
  /** Observatory was (re)opened: only D7 shows until a place is picked. */
  reset: () => void
  setObservatoryCard: (on: boolean) => void
}

export const useNavChain = create<NavChainState>((set) => ({
  depth: readDepth(),
  observatoryCard: false,
  reach: (step) => {
    const depth = depthOf(step)
    try { localStorage.setItem(KEY, String(depth)) } catch { /* lasts for this run only */ }
    set({ depth, observatoryCard: false })
  },
  reset: () => {
    try { localStorage.setItem(KEY, '0') } catch { /* lasts for this run only */ }
    set({ depth: 0, observatoryCard: false })
  },
  setObservatoryCard: (observatoryCard) => set({ observatoryCard })
}))

/** True once the person has picked down to `step` (so the dropdown that lists that step's children shows). */
export const useReached = (step: NavStep): boolean => useNavChain((s) => s.depth >= depthOf(step))
