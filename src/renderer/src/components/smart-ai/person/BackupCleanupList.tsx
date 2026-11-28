import React from 'react'
import type { GitRepoInfo, ReclaimableTarget } from '../../../../../shared/laptop'
import { card } from './ui'

const fmtSize = (b: number): string => (b >= 1e9 ? `${(b / 1e9).toFixed(2)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${(b / 1e3).toFixed(0)} KB`)

export function BackupCleanupList({
  repos,
  reclaimable,
  selectedRepos,
  selectedTargets,
  onToggleRepo,
  onToggleTarget
}: {
  repos: GitRepoInfo[]
  reclaimable: ReclaimableTarget[]
  selectedRepos: Set<string>
  selectedTargets: Set<string>
  onToggleRepo: (path: string) => void
  onToggleTarget: (id: string) => void
}): React.JSX.Element {
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section style={{ ...card, display: 'grid', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Docker, pacman & Safe Caches ({reclaimable.length})</h2>
        {reclaimable.length === 0 ? <p className="u-muted" style={{ margin: 0, fontSize: 13 }}>No reclaimable caches detected.</p> : reclaimable.map((t) => (
          <label key={t.id} data-testid={`cleanup-target-${t.id}`} className="u-s2 u-bd" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 10px', borderRadius: 8, cursor: 'pointer', fontSize: 12.5 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={selectedTargets.has(t.id)} onChange={() => onToggleTarget(t.id)} />
              <span>{t.label}</span>
              {t.requiresElevation ? <span className="u-warn" style={{ fontSize: 11 }}>[sudo]</span> : null}
            </span>
            <span className="u-ok" style={{ fontWeight: 700 }}>{fmtSize(t.bytes)}</span>
          </label>
        ))}
      </section>

      <section style={{ ...card, display: 'grid', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>All Laptop Git Repos ({repos.length})</h2>
        {repos.map((r) => (
          <label key={r.path} data-testid={`cleanup-repo-${r.name}`} className="u-s2 u-bd" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 10px', borderRadius: 8, opacity: r.safeToDelete ? 1 : 0.72, fontSize: 12.5 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <input type="checkbox" disabled={!r.safeToDelete} checked={selectedRepos.has(r.path)} onChange={() => onToggleRepo(r.path)} />
              <strong>{r.name}</strong>
              <span data-testid={`repo-badge-${r.name}`} className={[(r.safeToDelete ? 'u-wash-ok' : 'u-wash-warn'), (r.safeToDelete ? 'u-ok' : 'u-warn')].filter(Boolean).join(' ')} style={{ padding: '2px 6px', borderRadius: 4, fontSize: 10.5, fontWeight: 700 }}>
                {r.safeToDelete ? 'SAFE TO DELETE' : [!r.hasRemote && 'NO REMOTE', r.dirtyCount > 0 && `${r.dirtyCount} DIRTY`, r.aheadCount > 0 && `${r.aheadCount} AHEAD`, r.stashCount > 0 && `${r.stashCount} STASH`, r.backupMissing?.length && 'NOT FULLY BACKED UP'].filter(Boolean).join(' · ')}
              </span>
              <span className="u-muted" style={{ fontSize: 11 }} title={r.backupMissing?.length ? `Not on the remote yet: ${r.backupMissing.join('; ')}` : undefined}>{r.path}</span>
            </span>
            <span className="u-sec" style={{ fontWeight: 600 }}>{fmtSize(r.bytes)}</span>
          </label>
        ))}
      </section>
    </div>
  )
}
