import { useEffect } from 'react'
import { useCanLive, useObservatory } from '../lib/cosmos'

/** Tells main which world is chosen in the Observatory: WorldEScrapers (the users the system made), Voids Plans (its own people, workspaces and cards) or Earthly Being. Main then lists only that world's workspaces, profiles, cards and people. When the answer changes the lists are read again by reloading the screen. Mount once in the app. */
export function SystemHost(): null {
  const view = useObservatory((s) => s.view); const canLive = useCanLive() // both hooks always run: a hook behind && would change the hook order when the view switches and blank the whole window
  const world = canLive && view === 'system' ? 'system' : canLive && view === 'voidplans' ? 'void-plans' : 'earth'
  useEffect(() => {
    void window.api?.collections?.setWorld?.(world).then((r) => { if (r?.ok && r.value.changed) window.location.reload() }).catch(() => undefined)
  }, [world])
  return null
}
