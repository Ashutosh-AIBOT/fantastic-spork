import { useCallback, useEffect, useState } from 'react'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { personOfCard } from '../report/ReportGoalsPage'
import type { ControlView } from '../../../../../shared/scraper-control'

/** The Scraper Controller settings of the person whose card is on screen: the view, a way to change it (a patch), and any error. */
export function useControl(): { personId: string; view: ControlView | null; set: (patch: unknown) => Promise<void>; error: string | null } {
  const personId = personOfCard(useCurrentCard((s) => s.ctx.cardId))
  const [view, setView] = useState<ControlView | null>(null); const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    const load = (): void => { void window.api?.collections?.scraperControlState?.(personId).then((r) => { if (!live) return; if (r?.ok) { setView(r.value); setError(null) } else if (r) setError(r.error) }).catch(() => undefined) }
    load(); const t = setInterval(load, 60_000)
    return () => { live = false; clearInterval(t) }
  }, [personId])
  const set = useCallback(async (patch: unknown): Promise<void> => {
    const r = await window.api?.collections?.scraperControlSet?.({ personId, patch })
    if (r?.ok) { setView(r.value); setError(null) } else if (r) setError(r.error)
  }, [personId])
  return { personId, view, set, error }
}
