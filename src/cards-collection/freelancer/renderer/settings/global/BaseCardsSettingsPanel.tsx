import React, { useEffect, useState } from 'react'
import { BASE_CARD_LEVELS, CARD_LEVEL_IDS, type CardLevelId } from '../../../../../shared/card-levels'

export function BaseCardsSettingsPanel(): React.JSX.Element {
  const [counts, setCounts] = useState<Partial<Record<CardLevelId, number>>>({ L1: 1 })

  useEffect(() => {
    let alive = true
    const w = window as unknown as {
      api?: {
        profiles?: { list?: () => Promise<unknown[]> }
        dashboard?: { getSnapshot?: () => Promise<{ projects?: Array<{ project?: { cardType?: string } }> }> }
        people?: { list?: () => Promise<{ people?: unknown[] }> }
      }
    }
    void Promise.all([
      w.api?.profiles?.list?.().catch(() => []) ?? Promise.resolve([]),
      w.api?.dashboard?.getSnapshot?.().catch(() => ({ projects: [] })) ?? Promise.resolve({ projects: [] }),
      w.api?.people?.list?.().catch(() => ({ people: [] })) ?? Promise.resolve({ people: [] })
    ]).then(([profiles, snap, ppl]) => {
      if (!alive) return
      const projs = snap?.projects ?? []
      setCounts({
        L1: 1,
        L8: Array.isArray(ppl?.people) ? ppl.people.length : 0,
        L10: Array.isArray(profiles) ? profiles.length : 0,
        L11: projs.filter((p) => p.project?.cardType === 'smart_ai').length,
        L12: projs.filter((p) => p.project?.cardType !== 'smart_ai').length
      })
    })
    return () => { alive = false }
  }, [])

  return (
    <section data-testid="base-cards-viewer" style={{ display: 'grid', gap: 12 }}>
      <header>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>🧬 Base Reference Cards (L1–L12)</h2>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
          Read-only blueprints. Every live card inherits its tabs, child level, allowed kinds, and agent scope from its level base.
        </p>
      </header>
      <div style={{ display: 'grid', gap: 8 }}>
        {CARD_LEVEL_IDS.map((lv) => {
          const bp = BASE_CARD_LEVELS[lv]
          return (
            <div key={lv} data-testid={`base-card-${lv}`} style={{ padding: 10, borderRadius: 8, background: 'var(--surface-1)', border: '1px solid var(--border)', display: 'grid', gap: 4, fontSize: 12.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong>{bp.icon} {bp.level} · {bp.title}</strong>
                <span style={{ color: 'var(--info)', fontSize: 11.5 }}>{counts[lv] ?? 0} live card(s)</span>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{bp.description}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11.5 }}>
                Tabs: {bp.defaultTabs.map((t) => t.label).join(', ')} · Child: {bp.childLevel ?? 'None (Leaf)'} · Scope: {bp.agentScope}
                {bp.allowedKinds?.length ? ` · Kinds: ${bp.allowedKinds.join(', ')}` : ''}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
