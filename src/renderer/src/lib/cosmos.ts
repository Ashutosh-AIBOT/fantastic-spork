import { create } from 'zustand'
import { useNavMode } from './nav-mode'
import { HOME_PATH, isEarth, normalizePath, type CosmosPath } from '../../../shared/cosmos'

const KEY = 'cosmic:cosmos-path'
function read(): CosmosPath {
  try { return normalizePath(JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<CosmosPath> | null) } catch { return HOME_PATH }
}

interface CosmosState { path: CosmosPath; pick: (level: keyof CosmosPath, id: string) => void }
const ORDER: Array<keyof CosmosPath> = ['galaxy', 'arm', 'system', 'planet']

/** Which galaxy, arm, star system and planet is chosen. Picking a level resets the levels below it to their home or first choice. Remembered between starts. */
export const useCosmos = create<CosmosState>((set, get) => ({
  path: read(),
  pick: (level, id) => {
    const keep = ORDER.slice(0, ORDER.indexOf(level)).reduce<Partial<CosmosPath>>((p, k) => ({ ...p, [k]: get().path[k] }), {})
    const next = normalizePath({ ...keep, [level]: id })
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage may be blocked; the choice then lasts for this run only */ }
    set({ path: next })
  }
}))

/** True when the chosen planet is Earth, where Home and the working spaces live. */
export const useOnEarth = (): boolean => isEarth(useCosmos((s) => s.path))

export type ObservatoryView = 'stats' | 'people' | 'growth'
const VIEW_KEY = 'cosmic:observatory-view'
const readView = (): ObservatoryView => { try { const v = localStorage.getItem(VIEW_KEY); return v === 'stats' || v === 'growth' ? v : 'people' } catch { return 'people' } }

/** Which Observatory page is chosen. People is the one that shows Home, working spaces, profiles and cards. Remembered between starts. */
export const useObservatory = create<{ view: ObservatoryView; setView: (v: ObservatoryView) => void }>((set) => ({
  view: readView(),
  setView: (view) => { try { localStorage.setItem(VIEW_KEY, view) } catch { /* the choice then lasts for this run only */ } set({ view }) }
}))

/** True when Home, working spaces, profiles and cards are shown: on Earth, with Planet People chosen. */
export function useShowsPeople(): boolean {
  const onEarth = useOnEarth()
  const view = useObservatory((s) => s.view)
  return onEarth && view === 'people'
}

/** The Home view (a plain browser): chosen on Earth, or when the working-space buttons are not shown at all. */
export function useHomeView(): boolean {
  const shows = useShowsPeople()
  const mode = useNavMode((s) => s.mode)
  return !shows || mode === 'home'
}

/** The title of the start tab in the Home view: Home on Earth, Coming soon anywhere else. */
export const homeTabTitle = (): string => (isEarth(useCosmos.getState().path) ? 'Home' : 'Coming soon')
