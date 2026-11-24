import { create } from 'zustand'
import { useNavMode } from './nav-mode'
import { HOME_PATH, lifeOf, normalizePath, type CosmosPath } from '../../../shared/cosmos'
import { usePeople, usePersonOn } from './people'

const KEY = 'cosmic:cosmos-path'
function read(): CosmosPath {
  try { return normalizePath(JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<CosmosPath> | null) } catch { return HOME_PATH }
}

interface CosmosState { path: CosmosPath; pick: (level: keyof CosmosPath, id: string) => void; goHome: () => void; setPath: (path: CosmosPath) => void }
const ORDER: Array<keyof CosmosPath> = ['galaxy', 'arm', 'system', 'planet']

/** Which galaxy, arm, star system and planet is chosen. Picking a level resets the levels below it to their home or first choice. Remembered between starts. */
export const useCosmos = create<CosmosState>((set, get) => ({
  path: read(),
  pick: (level, id) => {
    const keep = ORDER.slice(0, ORDER.indexOf(level)).reduce<Partial<CosmosPath>>((p, k) => ({ ...p, [k]: get().path[k] }), {})
    const next = normalizePath({ ...keep, [level]: id })
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage may be blocked; the choice then lasts for this run only */ }
    set({ path: next })
  },
  setPath: (p) => {
    const next = normalizePath(p)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* lasts for this run only */ }
    set({ path: next })
  },
  goHome: () => { try { localStorage.setItem(KEY, JSON.stringify(HOME_PATH)) } catch { /* lasts for this run only */ } set({ path: HOME_PATH }) }
}))

export type ObservatoryView = 'stats' | 'people' | 'growth' | 'system' | 'xomni' | 'business' | 'voidplans' | 'starbusiness' | 'plans63'
const VIEW_KEY = 'cosmic:observatory-view'
const readView = (): ObservatoryView => { try { const v = localStorage.getItem(VIEW_KEY); return v === 'stats' || v === 'growth' || v === 'system' || v === 'xomni' || v === 'business' || v === 'voidplans' || v === 'starbusiness' || v === 'plans63' ? v : 'people' } catch { return 'people' } }

/** Which Observatory page is chosen. People (and Voids Plans, its own separate copy) is the one that shows Home, working spaces, profiles and cards. Remembered between starts. */
export const useObservatory = create<{ view: ObservatoryView; setView: (v: ObservatoryView) => void }>((set) => ({
  view: readView(),
  setView: (view) => { try { localStorage.setItem(VIEW_KEY, view) } catch { /* the choice then lasts for this run only */ } set({ view }) }
}))

/** True when a person can live on the chosen planet (the data says so). */
export const useCanLive = (): boolean => lifeOf(useCosmos((s) => s.path.planet)).possible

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
  const profileHome = useObservatory((s) => s.view === 'voidplans') // Home in Voids Plans is the person's Profile Home card, drawn with the full card screen
  return !shows || (mode === 'home' && !profileHome)
}

/** The title of the start tab in the Home view: Create account when a new person is expected, Home where people live, Coming soon anywhere else. */
export function homeTabTitle(): string {
  const { planet } = useCosmos.getState().path
  if (!lifeOf(planet).possible) return 'Coming soon'
  const { people, activeId } = usePeople.getState()
  return people.some((p) => p.id === activeId && p.planetId === planet) || !['people', 'voidplans'].includes(useObservatory.getState().view) ? 'Home' : 'Create account'
}
