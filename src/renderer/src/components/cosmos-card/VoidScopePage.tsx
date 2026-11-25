import React from 'react'
import { card, muted } from '../smart-ai/person/ui'

interface VoidScopePageProps {
  targetVoidId: string
  targetVoid: { id: string; name: string; note?: string; ready?: boolean } | undefined
  targetGalaxies: Array<{ id: string; name: string; icon?: string }>
  accent: string
  onOpenL2: () => void
  onOpenGalaxy: (galaxyId: string) => void
  onBack: () => void
}

/** Dedicated page inside L1 The Void for Void 01 / Void 02 / Void 03 showing what lives inside that Void. */
export function VoidScopePage({
  targetVoidId,
  targetVoid,
  targetGalaxies,
  accent,
  onOpenL2,
  onOpenGalaxy,
  onBack
}: VoidScopePageProps): React.JSX.Element {
  return (
    <section
      className="ws-content is-bare"
      data-testid={`void-scope-page-${targetVoidId}`}
      style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}
    >
      <div style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
        <header
          style={{
            ...card,
            background: `linear-gradient(135deg, rgba(${accent}, 0.16), rgba(15,23,42,0.9))`,
            border: `1px solid rgba(${accent}, 0.36)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap'
          }}
        >
          <div>
            <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>
              ◉ {targetVoid?.name ?? targetVoidId}
            </h1>
            <p style={{ margin: '4px 0 0', color: '#cbd5e1', fontSize: 13 }}>
              {targetVoid?.note ?? 'Void instance'} · {targetGalaxies.length} Galaxies inside {targetVoid?.name ?? targetVoidId}.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {targetVoid?.ready !== false ? (
              <button
                type="button"
                onClick={onOpenL2}
                style={{
                  padding: '8px 16px',
                  borderRadius: 10,
                  border: `1px solid rgba(${accent}, 0.5)`,
                  background: `rgba(${accent}, 0.22)`,
                  color: '#f8fafc',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Open L2 · {targetVoid?.name ?? targetVoidId} Card →
              </button>
            ) : null}
            <button
              type="button"
              onClick={onBack}
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.16)',
                background: 'rgba(15,23,42,0.65)',
                color: '#cbd5e1',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              ↩️ Back to The Void
            </button>
          </div>
        </header>

        <section style={card}>
          <h3 style={{ margin: 0, fontSize: 17 }}>
            Galaxies inside {targetVoid?.name ?? targetVoidId} ({targetGalaxies.length})
          </h3>
          {targetGalaxies.length === 0 ? (
            <p style={{ color: muted, margin: 0 }}>
              {targetVoid?.ready === false
                ? 'This Void is coming soon — no galaxies populated yet.'
                : 'No galaxies added here yet.'}
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
              {targetGalaxies.map((g) => (
                <div
                  key={g.id}
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: 'rgba(15,23,42,0.78)',
                    border: `1px solid rgba(${accent}, 0.3)`,
                    display: 'grid',
                    gap: 8
                  }}
                >
                  <strong style={{ fontSize: 15, color: '#f8fafc' }}>
                    {g.icon ?? '🌌'} {g.name}
                  </strong>
                  <button
                    type="button"
                    onClick={() => onOpenGalaxy(g.id)}
                    style={{
                      justifySelf: 'start',
                      padding: '6px 12px',
                      borderRadius: 8,
                      border: `1px solid rgba(${accent}, 0.45)`,
                      background: `rgba(${accent}, 0.18)`,
                      color: '#f8fafc',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Open {g.name} →
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
