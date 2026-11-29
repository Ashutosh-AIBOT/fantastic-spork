import { useCallback, useEffect, useState } from 'react'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { personOfCard } from '../report/ReportGoalsPage'
import type { MirrorView } from '../../../../../shared/mirror'

/** The Orbit Mirror of the person whose card is on screen: the latest (or chosen) day's analysis and every improvement. */
export function useMirror(): { personId: string; view: MirrorView | null; day: string | null; setDay: (d: string | null) => void; reload: () => void; error: string | null } {
  const personId = personOfCard(useCurrentCard((s) => s.ctx.cardId))
  const [view, setView] = useState<MirrorView | null>(null); const [day, setDay] = useState<string | null>(null); const [error, setError] = useState<string | null>(null)
  const reload = useCallback(() => { void window.api?.collections?.mirrorState?.({ personId, day: day ?? undefined }).then((r) => { if (r?.ok) { setView(r.value); setError(null) } else if (r) setError(r.error) }).catch(() => undefined) }, [personId, day])
  useEffect(() => { reload(); const t = setInterval(reload, 60_000); return () => clearInterval(t) }, [reload])
  return { personId, view, day, setDay, reload, error }
}
