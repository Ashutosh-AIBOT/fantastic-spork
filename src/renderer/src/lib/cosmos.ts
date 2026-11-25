import { create } from 'zustand'
import { useNavMode } from './nav-mode'
import { HOME_PATH, lifeOf, type CosmosPath } from '../../../shared/cosmos'
import { usePeople, usePersonOn } from './people'
import { getMergedCelestials, useCelestialStore } from './celestial-store'

const KEY = 'cosmic:cosmos-path'
const OBS_OPEN_KEY = 'cosmic:observatory-open'
export const EMPTY_COSMOS_PATH: CosmosPath = { galaxy: '', arm: '', system: '', planet: '' }

function readObservatoryOpen(): boolean {
  try {
    return localStorage.getItem(OBS_OPEN_KEY) === '1'
  } catch {
    return false
  }
}

function saveObservatoryOpen(open: boolean): void {
  try {
    if (open) localStorage.setItem(OBS_OPEN_KEY, '1')
    else localStorage.removeItem(OBS_OPEN_KEY)
  } catch {
    /* storage may be blocked */
  }
}

function read(): CosmosPath {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return EMPTY_COSMOS_PATH
    const parsed = JSON.parse(raw) as Partial<CosmosPath> | null
    if (!parsed || typeof parsed !== 'object') return EMPTY_COSMOS_PATH
    return {
      galaxy: typeof parsed.galaxy === 'string' ? parsed.galaxy : '',
      arm: typeof parsed.arm === 'string' ? parsed.arm : '',
      system: typeof parsed.system === 'string' ? parsed.system : '',
      planet: typeof parsed.planet === 'string' ? parsed.planet : ''
    }
  } catch {
    return EMPTY_COSMOS_PATH
  }
}

function savePath(next: CosmosPath): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage may be blocked; the choice then lasts for this run only */
  }
}

interface CosmosState {
  path: CosmosPath
  observatoryOpen: boolean
  pick: (level: keyof CosmosPath, id: string) => void
  clear: () => void
  goHome: () => void
  setPath: (path: CosmosPath) => void
  setObservatoryOpen: (open: boolean) => void
}
const ORDER: Array<keyof CosmosPath> = ['galaxy', 'arm', 'system', 'planet']

/** Which galaxy, arm, star system and planet is chosen. Picking a level clears downstream levels until clicked. Remembered between starts. */
export const useCosmos = create<CosmosState>((set, get) => ({
  path: read(),
  observatoryOpen: readObservatoryOpen(),
  pick: (level, id) => {
    const idx = ORDER.indexOf(level)
    const next: CosmosPath = { ...EMPTY_COSMOS_PATH }
    for (let i = 0; i < idx; i++) {
      const k = ORDER[i]!
      next[k] = get().path[k]
    }
    next[level] = id
    savePath(next)
    saveObservatoryOpen(false)
    set({ path: next, observatoryOpen: false })
  },
  clear: () => {
    savePath(EMPTY_COSMOS_PATH)
    saveObservatoryOpen(false)
    set({ path: EMPTY_COSMOS_PATH, observatoryOpen: false })
  },
  setPath: (p) => {
    const next: CosmosPath = {
      galaxy: typeof p.galaxy === 'string' ? p.galaxy : '',
      arm: typeof p.arm === 'string' ? p.arm : '',
      system: typeof p.system === 'string' ? p.system : '',
      planet: typeof p.planet === 'string' ? p.planet : ''
    }
    const prev = get().path
    const changed = prev.galaxy !== next.galaxy || prev.arm !== next.arm || prev.system !== next.system || prev.planet !== next.planet
    savePath(next)
    if (changed) {
      saveObservatoryOpen(false)
      set({ path: next, observatoryOpen: false })
    } else {
      set({ path: next })
    }
  },
  goHome: () => {
    savePath(HOME_PATH)
    saveObservatoryOpen(false)
    set({ path: HOME_PATH, observatoryOpen: false })
  },
  setObservatoryOpen: (open) => {
    saveObservatoryOpen(open)
    set({ observatoryOpen: open })
  }
}))

export type ObservatoryView = 'stats' | 'people' | 'growth' | 'system' | 'xomni' | 'business' | 'voidplans' | 'starbusiness' | 'plans63'
const VIEW_KEY = 'cosmic:observatory-view'
const readView = (): ObservatoryView => {
  try {
    const v = localStorage.getItem(VIEW_KEY)
    return v === 'stats' || v === 'growth' || v === 'system' || v === 'xomni' || v === 'business' || v === 'voidplans' || v === 'starbusiness' || v === 'plans63' ? v : 'people'
  } catch {
    return 'people'
  }
}

/** Which Observatory page is chosen. People (and Voids Plans, its own separate copy) is the one that shows Home, working spaces, profiles and cards. Remembered between starts. */
export const useObservatory = create<{ view: ObservatoryView; setView: (v: ObservatoryView) => void }>((set) => ({
  view: readView(),
  setView: (view) => {
    try {
      localStorage.setItem(VIEW_KEY, view)
    } catch {
      /* the choice then lasts for this run only */
    }
    set({ view })
  }
}))

/** True when a person can live on the chosen planet/celestial body (built-in or custom L6). */
export const useCanLive = (): boolean => {
  const { system, planet } = useCosmos((s) => s.path)
  const entities = useCelestialStore((s) => s.entities)
  if (!planet) return false
  const builtIn = lifeOf(planet)
  if (builtIn.possible) return true
  const custom = getMergedCelestials(system, entities).find((c) => c.id === planet && c.isCustom)
  return Boolean(custom?.life?.possible)
}

/** True when Home, working spaces, profiles and cards are shown: Planet People is chosen, life is possible on the planet and a person lives there. */
export function useShowsPeople(): boolean {
  const canLive = useCanLive()
  const view = useObservatory((s) => s.view)
  const person = usePersonOn(useCosmos((s) => s.path.planet))
  return canLive && (view === 'system' || ((view === 'people' || view === 'voidplans') && Boolean(person)))
}

/** The Home view (a plain browser): chosen on Earth, or when the working-space buttons are not shown at all. */
export function useHomeView(): boolean {
  const shows = useShowsPeople()
  const mode = useNavMode((s) => s.mode)
  const profileHome = useObservatory((s) => s.view === 'voidplans')
  return !shows || (mode === 'home' && !profileHome)
}

/** The title of the start tab in the Home view: Create account when a new person is expected, Home where people live, Coming soon anywhere else. */
export function homeTabTitle(): string {
  const { system, planet } = useCosmos.getState().path
  const entities = useCelestialStore.getState().entities
  const builtIn = lifeOf(planet).possible
  const custom = getMergedCelestials(system, entities).find((c) => c.id === planet && c.isCustom)?.life?.possible
  if (!builtIn && !custom) return 'Coming soon'
  const { people, activeId } = usePeople.getState()
  return people.some((p) => p.id === activeId && p.planetId === planet) || !['people', 'voidplans'].includes(useObservatory.getState().view)
    ? 'Home'
    : 'Create account'
}
