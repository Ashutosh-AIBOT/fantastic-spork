import { create } from 'zustand'
import { lifeOf } from '../../../shared/cosmos'
import { useCosmos, useObservatory, type ObservatoryView } from './cosmos'
import { useNavMode, type NavMode } from './nav-mode'
import { applyWorld, useWorld, type SpaceName, type WorldName } from './world'

/** The world and space a place (Observatory view) and mode (Home / Working Space / My Companies) mean. Elsewhere than where life is possible it is always Earthly Being's. */
export function worldFor(view: ObservatoryView, mode: NavMode, canLive: boolean): { world: WorldName; space: SpaceName } {
  return { world: canLive && view === 'system' ? 'system' : canLive && view === 'voidplans' ? 'void-plans' : 'earth', space: mode === 'companies' ? 'companies' : 'workspace' }
}

/** What the user chose that is still being switched to: the dropdown shows a spinner on it while the old screen stays. */
export const usePendingSwitch = create<{ view: ObservatoryView | null; mode: NavMode | null }>(() => ({ view: null, mode: null }))

let latest = 0
/**
 * Changes the Observatory place and/or the mode as one step (`after` runs in that same moment). Main is told and the screen's data is read first; only when that is ready does the choice (the button label, the buttons, the page)
 * change, in the same moment as the data. So the bar never shows the new place over the old world's lists. A switch that needs no new data, or that a later click replaced, commits at once or not at all.
 */
export function switchTo(target: { view?: ObservatoryView; mode?: NavMode }, after?: () => void): Promise<void> {
  const view = target.view ?? useObservatory.getState().view
  const mode = target.mode ?? useNavMode.getState().mode
  const { world, space } = worldFor(view, mode, lifeOf(useCosmos.getState().path.planet).possible)
  const cur = useWorld.getState()
  const commit = (): void => { if (target.view) useObservatory.getState().setView(target.view); if (target.mode) useNavMode.getState().setMode(target.mode); after?.() }
  const noApi = typeof window === 'undefined' || !window.api?.collections?.setWorld
  if (noApi || (cur.ready && cur.world === world && cur.space === space)) { latest++; commit(); return Promise.resolve() }
  const mine = ++latest
  usePendingSwitch.setState({ view: target.view ?? null, mode: target.mode ?? null })
  return applyWorld(world, space, () => { if (mine === latest) commit() }).finally(() => { if (mine === latest) usePendingSwitch.setState({ view: null, mode: null }) })
}
