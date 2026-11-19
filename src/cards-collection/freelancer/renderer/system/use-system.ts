import { useEffect, useState } from 'react'
import type { SystemTree } from '../../../../shared/system'

/** Domains-Lord's workspaces and cards, as the system built them. */
export function useSystemTree(): { tree: SystemTree | null; error: string | null } {
  const [tree, setTree] = useState<SystemTree | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    window.api.collections.systemTree().then((r) => { if (r.ok) setTree(r.value); else setError(r.error) }).catch((e) => setError(String(e)))
  }, [])
  return { tree, error }
}
