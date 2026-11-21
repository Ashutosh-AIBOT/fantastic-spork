import { useEffect } from 'react'
import { useCanLive, useObservatory } from '../lib/cosmos'
import { useNavMode } from '../lib/nav-mode'
import { worldFor } from '../lib/switch'
import { applyWorld } from '../lib/world'

/** Tells main which world is chosen in the Observatory (WorldEScrapers, Voids Plans or Earthly Being) and which space (Working Space or My Companies); main then lists only that world's and space's workspaces, profiles, cards and people. Choices made in the bar go through `switchTo` (data first, then the choice); this is the safety net for the saved choice at start and for anything else that sets them. The screen's data is read again in place, without reloading the page (see `lib/world.ts`). Mount once in the app. */
export function SystemHost(): null {
  const view = useObservatory((s) => s.view); const canLive = useCanLive() // both hooks always run: a hook behind && would change the hook order when the view switches and blank the whole window
  const mode = useNavMode((s) => s.mode)
  const { world, space } = worldFor(view, mode, canLive)
  useEffect(() => { void applyWorld(world, space) }, [world, space])
  return null
}
