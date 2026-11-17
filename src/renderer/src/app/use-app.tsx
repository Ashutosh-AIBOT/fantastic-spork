import { useAppState } from './use-app-state'
import { useAppLayout } from './use-app-layout'

/** Everything the app shell needs: state first, then layout built from it. */
export function useApp() {
  const a = useAppState()
  const b = useAppLayout(a)
  return { ...a, ...b }
}

export type AppCtx = ReturnType<typeof useApp>
