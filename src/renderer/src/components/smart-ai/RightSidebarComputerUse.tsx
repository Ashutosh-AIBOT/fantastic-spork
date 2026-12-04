import React, { useCallback, useEffect, useState } from 'react'
import type { CardLevelId } from '../../../../shared/card-levels'
import { resolveRolePolicy } from '../../../../shared/card-roles'
import { useCurrentCard } from '../../lib/activity/use-card-activity'

interface CuaSessionView {
  cardId: string
  status: 'active' | 'queued'
  agent?: string
  task: string
  ramMb: number
}

/** Right Sidebar toggle for Computer Use on the active card (auto-turns OFF when task finishes). */
export function RightSidebarComputerUse({
  id,
  title,
  level,
  cardType
}: {
  id: string
  title?: string
  level?: CardLevelId | 'app'
  cardType?: string
}): React.JSX.Element | null {
  const card = useCurrentCard((s) => s.ctx)
  const cardId = card.cardId === 'app' ? id : card.cardId
  const effectiveLevel = level ?? card.level
  const effectiveCardType = cardType ?? card.cardType
  const cardName = title || card.label || cardId
  const canUseCua = resolveRolePolicy({
    id: cardId,
    level: (effectiveLevel === 'app' ? 'L11' : effectiveLevel) as CardLevelId,
    cardType: effectiveCardType
  }).canUseComputerUse

  const [session, setSession] = useState<CuaSessionView | null>(null)
  const [ramPct, setRamPct] = useState<number>(0)
  const [busy, setBusy] = useState(false)
  const api = window.api?.collections

  const refresh = useCallback(async () => {
    const r = await api?.cuaHubState?.()
    if (r?.ok && r.value && typeof r.value === 'object') {
      const st = r.value as { ram?: { usedPercent?: number }; sessions?: CuaSessionView[] }
      setRamPct(st.ram?.usedPercent ?? 0)
      setSession((st.sessions ?? []).find((s) => s.cardId === cardId) ?? null)
    }
  }, [api, cardId])

  useEffect(() => {
    if (!canUseCua) return
    void refresh()
    const t = setInterval(() => void refresh(), 5000)
    const onSync = (): void => { void refresh() }
    window.addEventListener('cosmic:freelancer-controller-sync', onSync)
    return () => { clearInterval(t); window.removeEventListener('cosmic:freelancer-controller-sync', onSync) }
  }, [canUseCua, refresh])

  if (!canUseCua) return null

  const toggle = async (): Promise<void> => {
    if (busy) return
    setBusy(true)
    try {
      await api?.cuaHubToggle?.({
        cardId,
        cardName,
        level: effectiveLevel === 'app' ? 'L11' : effectiveLevel,
        ...(effectiveCardType ? { cardType: effectiveCardType } : {}),
        agent: 'Xomni',
        enabled: !session,
        task: !session ? 'Interactive Computer Use session' : undefined
      })
      await refresh()
      window.dispatchEvent(new CustomEvent('cosmic:freelancer-controller-sync', { detail: { cardId } }))
    } finally {
      setBusy(false)
    }
  }

  const isOn = Boolean(session)
  const isQueued = session?.status === 'queued'

  return (
    <div
      data-testid="right-sidebar-computer-use"
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '7px 9px', borderRadius: 10, border: '1px solid var(--border-subtle)', background: isOn ? 'rgba(56,189,248,0.08)' : 'rgba(255,255,255,0.02)' }}
    >
      <button
        type="button"
        disabled={busy}
        onClick={() => void toggle()}
        data-testid="right-sidebar-cua-toggle"
        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, background: 'transparent', border: 'none', color: 'var(--text)', cursor: 'pointer', padding: 0, fontSize: 11.5, fontWeight: 600 }}
        title="Toggle Computer Use for this card (auto-turns OFF when task finishes)"
      >
        <span>🖥️ Computer Use</span>
        <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 999, background: isQueued ? 'rgba(245,158,11,0.2)' : isOn ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.08)', color: isQueued ? '#fbbf24' : isOn ? '#4ade80' : 'var(--text-muted)' }}>
          {isQueued ? 'QUEUED' : isOn ? `ON${session?.agent ? ` · ${session.agent}` : ''}` : 'OFF'}
        </span>
      </button>
      <span className="u-muted" style={{ fontSize: 10 }} title="System RAM usage">{ramPct}% RAM</span>
    </div>
  )
}
