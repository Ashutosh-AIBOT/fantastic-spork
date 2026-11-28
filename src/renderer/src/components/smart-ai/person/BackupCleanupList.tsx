import React from 'react'
import type { GitRepoInfo, ReclaimableTarget } from '../../../../../shared/laptop'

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
    <div className="s-0951cbab">
      <section className="u-card s-d7263132">
        <h2 className="s-20578ec9">Docker, pacman & Safe Caches ({reclaimable.length})</h2>
        {reclaimable.length === 0 ? <p className="u-muted s-9b0c8c0a">No reclaimable caches detected.</p> : reclaimable.map((t) => (
          <label key={t.id} data-testid={`cleanup-target-${t.id}`} className="u-s2 u-bd s-bcf675cc">
            <span className="s-ca8dfae5">
              <input type="checkbox" checked={selectedTargets.has(t.id)} onChange={() => onToggleTarget(t.id)} />
              <span>{t.label}</span>
              {t.requiresElevation ? <span className="u-warn s-a1145300">[sudo]</span> : null}
            </span>
            <span className="u-ok s-5db75d4d">{fmtSize(t.bytes)}</span>
          </label>
        ))}
      </section>

      <section className="u-card s-d7263132">
        <h2 className="s-20578ec9">All Laptop Git Repos ({repos.length})</h2>
        {repos.map((r) => (
          <label key={r.path} data-testid={`cleanup-repo-${r.name}`} className="u-s2 u-bd" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 10px', borderRadius: 8, opacity: r.safeToDelete ? 1 : 0.72, fontSize: 12.5 }}>
            <span className="s-2feaef2d">
              <input type="checkbox" disabled={!r.safeToDelete} checked={selectedRepos.has(r.path)} onChange={() => onToggleRepo(r.path)} />
              <strong>{r.name}</strong>
              <span data-testid={`repo-badge-${r.name}`} className={[(r.safeToDelete ? 'u-wash-ok' : 'u-wash-warn'), (r.safeToDelete ? 'u-ok' : 'u-warn')].filter(Boolean).join(' ')} style={{ padding: '2px 6px', borderRadius: 4, fontSize: 10.5, fontWeight: 700 }}>
                {r.safeToDelete ? 'SAFE TO DELETE' : [!r.hasRemote && 'NO REMOTE', r.dirtyCount > 0 && `${r.dirtyCount} DIRTY`, r.aheadCount > 0 && `${r.aheadCount} AHEAD`, r.stashCount > 0 && `${r.stashCount} STASH`, r.backupMissing?.length && 'NOT FULLY BACKED UP'].filter(Boolean).join(' · ')}
              </span>
              <span className="u-muted s-a1145300" title={r.backupMissing?.length ? `Not on the remote yet: ${r.backupMissing.join('; ')}` : undefined}>{r.path}</span>
            </span>
            <span className="u-sec s-21a1be8a">{fmtSize(r.bytes)}</span>
          </label>
        ))}
      </section>
    </div>
  )
}
