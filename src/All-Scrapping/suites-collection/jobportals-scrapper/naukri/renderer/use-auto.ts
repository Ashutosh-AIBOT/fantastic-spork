import { useCallback, useEffect, useState } from 'react'
import type { NaukriAutoStatus } from '../../../../../shared/contracts/ipc/naukri-api'

/** Where auto apply is (queue, next application, stop reason); refreshed when the service changes. */
export function useAutoStatus(): { status: NaukriAutoStatus | null; reset: () => Promise<void> } {
  const [status, setStatus] = useState<NaukriAutoStatus | null>(null)
  const load = useCallback(async () => { const r = await window.api?.naukri?.autoStatus(); if (r?.ok) setStatus(r.value) }, [])
  useEffect(() => { void load(); const off = window.api?.naukri?.onChanged?.(() => void load()); const t = setInterval(() => void load(), 20000); return () => { off?.(); clearInterval(t) } }, [load])
  return { status, reset: async () => { await window.api?.naukri?.autoReset(); await load() } }
}
