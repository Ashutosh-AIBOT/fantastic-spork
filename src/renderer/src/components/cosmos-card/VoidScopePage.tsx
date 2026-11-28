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
      className="ws-content is-bare s-2372ee4c"
      data-testid={`void-scope-page-${targetVoidId}`}
    >
      <div className="s-549cf686">
        <header
          className="u-card u-wash-accent u-bd-accent-soft page-header s-f87cc095"
        >
          <span className="icon-tile" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18" /></svg>
          </span>
          <div className="s-76cb05bf">
            <h1 data-testid="page-title" className="s-febf4dca">
              {targetVoid?.name ?? targetVoidId}
            </h1>
            <p className="u-sec s-dbbc2377">
              {targetVoid?.note ?? 'Void instance'} · {targetGalaxies.length} Galaxies inside {targetVoid?.name ?? targetVoidId}.
            </p>
          </div>
          <div className="actions s-aea80b72">
            {targetVoid?.ready !== false ? (
              <button
                type="button"
                onClick={onOpenL2}
                className="u-bd-accent-soft u-wash-accent u-text s-58bde966"
              >
                Open L2 · {targetVoid?.name ?? targetVoidId} Card →
              </button>
            ) : null}
            <button
              type="button"
              onClick={onBack}
              className="u-bd-strong u-s2 u-sec s-cc3c466e"
            >
              ↩️ Back to The Void
            </button>
          </div>
        </header>

        <section className="u-card">
          <h3 className="s-a270944d">
            Galaxies inside {targetVoid?.name ?? targetVoidId} ({targetGalaxies.length})
          </h3>
          {targetGalaxies.length === 0 ? (
            <p className="u-muted s-2a0ca835">
              {targetVoid?.ready === false
                ? 'This Void is coming soon — no galaxies populated yet.'
                : 'No galaxies added here yet.'}
            </p>
          ) : (
            <div className="s-6bb76e8e">
              {targetGalaxies.map((g) => (
                <div
                  key={g.id}
                  className="u-s2 u-bd-accent-soft s-fb08afd1"
                >
                  <strong className="u-text s-a428bafc">
                    {g.icon ?? '🌌'} {g.name}
                  </strong>
                  <button
                    type="button"
                    onClick={() => onOpenGalaxy(g.id)}
                    className="u-bd-accent-soft u-wash-accent u-text s-89fb9e33"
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
