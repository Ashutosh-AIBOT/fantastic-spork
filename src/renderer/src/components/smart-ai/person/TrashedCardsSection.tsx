import React, { useState } from 'react'
import { daysLeftInTrash, restoreTrashedCard } from '../../../../../shared/card-trash'
import { CARD_TYPES } from '../../../../../shared/card-types'
import type { DashboardProject, ProjectCardType } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'

const typeMeta = new Map(CARD_TYPES.map((t) => [t.id, t]))

function formatDate(iso?: string): string {
  if (!iso) return 'Unknown'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? 'Unknown' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

/** 7-day Trash panel inside All Profile Cards: restore with full history or permanently delete. */
export function TrashedCardsSection({
  trashed,
  profileMap
}: {
  trashed: DashboardProject[]
  profileMap: Map<string, string>
}): React.JSX.Element {
  const upsertProject = useDashboardStore((s) => s.upsertProject)
  const deleteProject = useDashboardStore((s) => s.deleteProject)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const handleRestore = async (p: DashboardProject): Promise<void> => {
    setBusyId(p.id)
    try { await upsertProject(restoreTrashedCard(p)) } finally { setBusyId(null) }
  }

  const handlePermanentDelete = async (id: string): Promise<void> => {
    setBusyId(id)
    try { await deleteProject(id); setConfirmId(null) } finally { setBusyId(null) }
  }

  if (trashed.length === 0) {
    return (
      <div data-testid="profile-cards-trash-empty" className="u-card u-muted s-ac532f87">
        Trash is empty. Deleted cards stay here for <strong>7 days</strong> with all chat history, sources, and schedules preserved before permanent auto-deletion.
      </div>
    )
  }

  return (
    <div data-testid="profile-cards-trash-section" className="s-a20655ad">
      {trashed.map((p) => {
        const meta = typeMeta.get((p.cardType ?? 'freelance') as ProjectCardType)
        const [icon = '📁', ...rest] = (meta?.label ?? '📁 Project').split(' ')
        const daysLeft = daysLeftInTrash(p)
        const busy = busyId === p.id
        return (
          <div key={p.id} data-testid={`trashed-card-item-${p.id}`} className="u-s2 u-bd u-sh-sm s-69243076">
            <div className="s-22305827">
              <span className="u-wash-accent u-accent u-bd-accent-soft s-de5e0e82">{icon} {rest.join(' ') || 'Project'}</span>
              <span className="u-wash-danger u-danger s-c393a506" data-testid={`trashed-days-left-${p.id}`}>
                {daysLeft === 0 ? 'Expires today' : `${daysLeft}d left`}
              </span>
            </div>
            <div className="s-5095f43b">
              <div className="u-text s-1f1b6be3">{p.name}</div>
              <div className="u-muted s-65023415">👤 {profileMap.get(p.profileId) ?? 'Profile'} · Deleted {formatDate(p.deletedAt)} {p.deletedBy ? `by ${p.deletedBy}` : ''}</div>
              {p.description ? <div className="u-muted s-65023415">{p.description}</div> : null}
            </div>
            <div className="s-22305827" style={{ justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" disabled={busy} data-testid={`trash-restore-${p.id}`} onClick={() => void handleRestore(p)} className="u-bd-accent-soft u-wash-accent u-text s-3d80be8b">
                {busy ? 'Working...' : '↩ Restore'}
              </button>
              {confirmId === p.id ? (
                <>
                  <button type="button" disabled={busy} data-testid={`trash-confirm-delete-${p.id}`} onClick={() => void handlePermanentDelete(p.id)} className="btn btn-danger btn-sm">Confirm Forever</button>
                  <button type="button" disabled={busy} onClick={() => setConfirmId(null)} className="btn btn-ghost btn-sm">Cancel</button>
                </>
              ) : (
                <button type="button" disabled={busy} data-testid={`trash-delete-forever-${p.id}`} onClick={() => setConfirmId(p.id)} className="u-bd u-s1 u-danger s-3d80be8b">Delete Forever</button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
