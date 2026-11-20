import { useEffect } from 'react'
import { useCanLive, useObservatory } from '../lib/cosmos'
import { useNavMode } from '../lib/nav-mode'
import { applyWorld } from '../lib/world'

/** Tells main which world is chosen in the Observatory (WorldEScrapers, Voids Plans or Earthly Being) and which space (Working Space or My Companies); main then lists only that world's and space's workspaces, profiles, cards and people. The screen's data is read again in place, without reloading the page (see `lib/world.ts`). Mount once in the app. */
export function SystemHost(): null {
  const view = useObservatory((s) => s.view); const canLive = useCanLive() // both hooks always run: a hook behind && would change the hook order when the view switches and blank the whole window
  const space = useNavMode((s) => (s.mode === 'companies' ? 'companies' : 'workspace'))
  const world = canLive && view === 'system' ? 'system' : canLive && view === 'voidplans' ? 'void-plans' : 'earth'
  useEffect(() => { void applyWorld(world, space) }, [world, space])
  return null
}
