import React, { useEffect, useState } from 'react'
import { useDashboardStore } from '../hooks/useDashboard'
import { useSpecialCardUi } from '../lib/special-card-ui'

interface Snapshot { image: string; bounds: { x: number; y: number; width: number; height: number } }

/**
 * A website page is hidden while a dropdown or window is open over it (a page paints above all of the app). This shows the last picture of the page in its place,
 * so the area is not empty and the dropdown reads fully above it. It never takes clicks and never counts as an overlay itself. Mount once in the app.
 */
export function EmbedSnapshot(): React.JSX.Element | null {
  const [snap, setSnap] = useState<Snapshot | null>(null)
  const basicActiveTab = useDashboardStore((s) => s.basicActiveTab)
  const cosmicSelectedCardId = useDashboardStore((s) => s.cosmicSelectedCardId)
  const hasSpecialCard = useSpecialCardUi((s) => s.activeKind !== null)
  const specialTab = useSpecialCardUi((s) => s.activeTab)
  useEffect(() => window.api?.collections?.onEmbedSnapshot?.(setSnap), [])
  useEffect(() => { setSnap(null) }, [basicActiveTab, cosmicSelectedCardId, hasSpecialCard, specialTab])
  if (!snap) return null
  const { x, y, width, height } = snap.bounds
  return <img alt="" aria-hidden data-testid="embed-snapshot" data-embed-ignore src={`data:image/jpeg;base64,${snap.image}`} style={{ position: 'fixed', left: x, top: y, width, height, objectFit: 'fill', zIndex: 5, pointerEvents: 'none' }} />
}
