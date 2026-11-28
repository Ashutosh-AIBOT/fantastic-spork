import React from 'react'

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
  accent: _accent,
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
          className="u-card u-wash-accent u-bd-accent-soft page-header" style={{ flexWrap: 'wrap', gap: 16 }}
        >
          <span className="icon-tile" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18" /></svg>
          </span>
          <div style={{ flex: '1 1 220px', minWidth: 0 }}>
            <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>
              {targetVoid?.name ?? targetVoidId}
            </h1>
            <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13 }}>
              {targetVoid?.note ?? 'Void instance'} · {targetGalaxies.length} Galaxies inside {targetVoid?.name ?? targetVoidId}.
            </p>
          </div>
          <div className="actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {targetVoid?.ready !== false ? (
              <button
                type="button"
                onClick={onOpenL2}
                className="u-bd-accent-soft u-wash-accent u-text" style={{ padding: '8px 16px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
              >
                Open L2 · {targetVoid?.name ?? targetVoidId} Card →
              </button>
            ) : null}
            <button
              type="button"
              onClick={onBack}
              className="u-bd-strong u-s2 u-sec" style={{ padding: '8px 14px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
            >
              ↩️ Back to The Void
            </button>
          </div>
        </header>

        <section className="u-card">
          <h3 style={{ margin: 0, fontSize: 17 }}>
            Galaxies inside {targetVoid?.name ?? targetVoidId} ({targetGalaxies.length})
          </h3>
          {targetGalaxies.length === 0 ? (
            <p className="u-muted" style={{ margin: 0 }}>
              {targetVoid?.ready === false
                ? 'This Void is coming soon — no galaxies populated yet.'
                : 'No galaxies added here yet.'}
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
              {targetGalaxies.map((g) => (
                <div
                  key={g.id}
                  className="u-s2 u-bd-accent-soft" style={{ padding: 14, borderRadius: 10, display: 'grid', gap: 8 }}
                >
                  <strong className="u-text" style={{ fontSize: 15 }}>
                    {g.icon ?? '🌌'} {g.name}
                  </strong>
                  <button
                    type="button"
                    onClick={() => onOpenGalaxy(g.id)}
                    className="u-bd-accent-soft u-wash-accent u-text" style={{ justifySelf: 'start', padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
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
