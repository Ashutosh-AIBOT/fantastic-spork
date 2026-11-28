import React, { useEffect, useState } from 'react'
import type { ActivityEvent, CardActivitySummary } from '../../../../../shared/card-activity'
import type { KeyView } from '../../../../../shared/card-keys'
import { SCOPE_TABLE } from '../../../../../shared/card-scope'
import { useDashboardStore } from '../../../hooks/useDashboard'
import type { CardContext } from '../../../lib/activity/capture'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'
import { useSpecialCardUi } from '../../../lib/special-card-ui'

/** Agents that called this card over MCP, from its own log (`agent mcp:<name> · tool · status`). */
export function agentsFromLog(events: readonly ActivityEvent[]): string[] {
  const names = new Set<string>()
  for (const e of events) { const m = /agent mcp:([a-z0-9._-]+)/i.exec(e.detail ?? ''); if (m) names.add(m[1]!) }
  return [...names].sort()
}

/** The passport as plain text: safe to paste anywhere (ids and names only, never a key or token). */
export function passportText(ctx: CardContext, p: { firstSeen: string | null; agents: string[]; keys: Pick<KeyView, 'label' | 'fingerprint'>[] }): string {
  const scope = ctx.level !== 'app' ? SCOPE_TABLE[ctx.level] : null
  return [
    `Card: ${ctx.label}`,
    `Id: ${ctx.cardId}`,
    `Type: ${ctx.level}${scope ? ` · ${scope.card}` : ''}`,
    `Path: ${(ctx.path ?? []).map((s) => s.name || s.id).join(' › ') || '—'}`,
    `First seen: ${p.firstSeen ?? 'not yet'}`,
    `Agents may reach: ${scope?.agentScope ?? '—'}`,
    `Agents that used it: ${p.agents.join(', ') || 'none yet'}`,
    `Keys it can use: ${p.keys.map((k) => `${k.label} (${k.fingerprint})`).join(', ') || 'none'}`
  ].join('\n')
}

/** P17 card passport, shown on a card's About page. */
export function CardPassport(): React.JSX.Element | null {
  const ctx = useCurrentCard((s) => s.ctx)
  const specialKind = useSpecialCardUi((s) => s.activeKind)
  const specialTab = useSpecialCardUi((s) => s.activeTab)
  const basicTab = useDashboardStore((s) => s.basicActiveTab)
  const onAbout = specialKind ? specialTab === 'about' : basicTab === 'smart:about' || basicTab === 'about'
  const [info, setInfo] = useState<{ firstSeen: string | null; agents: string[]; keys: KeyView[] }>({ firstSeen: null, agents: [], keys: [] })
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!onAbout || ctx.cardId === 'app') return
    let live = true
    const api = window.api?.collections
    const path = ctx.path?.map((p) => ({ level: p.level, id: p.id, name: p.name }))
    void Promise.all([
      api?.activityCards?.(),
      api?.activityRead?.({ cardId: ctx.cardId, kinds: ['log', 'agent'], limit: 2000 }),
      path?.length ? api?.keysList?.({ path }) : undefined
    ]).then(([cards, log, keys]) => {
      if (!live) return
      const me = cards?.ok ? (cards.value as CardActivitySummary[]).find((c) => c.cardId === ctx.cardId) : undefined
      setInfo({ firstSeen: me?.days[0] ?? null, agents: log?.ok ? agentsFromLog(log.value) : [], keys: keys?.ok ? keys.value : [] })
    }).catch(() => undefined)
    return () => { live = false }
  }, [onAbout, ctx])
  if (!onAbout || ctx.cardId === 'app') return null
  const text = passportText(ctx, info)
  return (
    <section data-testid="card-passport" aria-label="Card passport" style={{ margin: '10px 22px 0', padding: '10px 14px', borderRadius: 12, border: '1px solid color-mix(in srgb, var(--accent) 16%, transparent)', background: 'var(--surface-1)', display: 'grid', gap: 4, flex: '0 0 auto' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 13 }}>🪪 Card passport</strong>
        <button type="button" data-testid="passport-copy" className="cosmic-btn-secondary" style={{ fontSize: 11, padding: '2px 8px' }} onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }) }}>{copied ? 'Copied' : 'Copy'}</button>
      </span>
      <pre style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', fontFamily: 'ui-monospace, monospace' }}>{text}</pre>
    </section>
  )
}
