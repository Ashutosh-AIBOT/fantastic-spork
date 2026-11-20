import { useEffect } from 'react'
import { useCanLive, useObservatory } from '../lib/cosmos'

/** Tells main whether the System user is chosen (Planet → System); main then lists only the system's workspaces, profiles and cards, or only the person's own. When the answer changes the lists are read again by reloading the screen. Mount once in the app. */
export function SystemHost(): null {
  const on = useObservatory((s) => s.view) === 'system' && useCanLive()
  useEffect(() => {
    void window.api?.collections?.systemActive?.(on).then((r) => { if (r?.ok && r.value.changed) window.location.reload() }).catch(() => undefined)
  }, [on])
  return null
}
