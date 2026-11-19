import { useCallback, useEffect, useState } from 'react'
import type { NaukriApplyOpened, NaukriApplyPressed } from '../../../../../shared/contracts/ipc/naukri-api'

export type ApplyPhase = { kind: 'opening' } | { kind: 'opened'; page: NaukriApplyOpened } | { kind: 'pressing' } | { kind: 'done'; page: NaukriApplyOpened; result: NaukriApplyPressed } | { kind: 'error'; message: string }

/** One supervised apply: open the job in the apply window (reads only), then press Apply after the person confirmed. */
export function useApply(jobKey: string): { phase: ApplyPhase; press: () => Promise<void>; close: () => void } {
  const [phase, setPhase] = useState<ApplyPhase>({ kind: 'opening' })
  useEffect(() => {
    let live = true
    void window.api?.naukri?.applyOpen(jobKey).then((r) => { if (live) setPhase(r?.ok ? { kind: 'opened', page: r.value } : { kind: 'error', message: r ? r.error : 'The Naukri service is not available.' }) })
    return () => { live = false }
  }, [jobKey])
  const press = useCallback(async () => {
    if (phase.kind !== 'opened') return
    const page = phase.page; setPhase({ kind: 'pressing' })
    const r = await window.api?.naukri?.applyPress(jobKey)
    setPhase(r?.ok ? { kind: 'done', page, result: r.value } : { kind: 'error', message: r ? r.error : 'The Naukri service is not available.' })
  }, [jobKey, phase])
  return { phase, press, close: () => { void window.api?.naukri?.applyClose() } }
}
