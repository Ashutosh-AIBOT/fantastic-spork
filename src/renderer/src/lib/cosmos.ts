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

/** The Home view (a plain browser): chosen on Earth, or not on Earth at all, where there are no working spaces. */
export function useHomeView(): boolean {
  const onEarth = useOnEarth()
  const mode = useNavMode((s) => s.mode)
  return !onEarth || mode === 'home'
}
