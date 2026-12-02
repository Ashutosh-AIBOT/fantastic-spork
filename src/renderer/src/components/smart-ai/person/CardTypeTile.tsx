import React, { useState } from 'react'
import { markCardTrashed } from '../../../../../shared/card-trash'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { selectProjectFromNavbar } from '../../../layout/navbar-project'
import { CardQuickEditModal } from './CardQuickEditModal'

const formatShortDate = (iso?: string): string => {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

/** One systematic project card tile inside CardTypePage. */
export function CardTypeTile({
  project,
  index,
  icon,
  cleanTitle,
  accent: _accent,
  profileName
}: {
  project: DashboardProject
  index: number
  icon: string
  cleanTitle: string
  accent: string
  profileName: string
}): React.JSX.Element {
  const [editing, setEditing] = useState(false)
  const enabledPowers = Object.values(project.powers ?? {}).filter((pw) => pw?.enabled).length
  const sourceCount = project.sources?.length ?? 0
  const monitorCount = project.monitors?.length ?? 0
  const statusLabel = project.workflowStatus ? project.workflowStatus.replace(/_/g, ' ') : 'active'

  return (
    <div
      data-testid={`card-type-item-${project.id}`}
      className="u-s2 u-bd-accent-soft u-sh-sm s-69243076"
    >
      <div className="s-22305827">
        <span
          className="u-wash-accent u-accent u-bd-accent-soft s-de5e0e82"
        >
          {icon} #{String(index + 1).padStart(2, '0')} · {cleanTitle}
        </span>
        <span
          className="u-wash-ok u-ok s-c393a506"
        >
          {statusLabel}
        </span>
      </div>

      <div className="s-5095f43b">
        <div className="u-text s-1f1b6be3">{project.name}</div>
        <div className="u-muted s-65023415">
          👤 {profileName}
        </div>
        {project.clientName && project.clientName !== project.name ? (
          <div className="u-sec s-11fcdc57">🏢 Client: {project.clientName}</div>
        ) : null}
        {project.description ? (
          <div className="u-muted s-65023415">{project.description}</div>
        ) : null}
      </div>

      <div
        className="u-s1 u-bd u-sec s-44f076a0"
      >
        <div><span className="u-muted">Powers</span><br /><strong>⚡ {enabledPowers}</strong></div>
        <div><span className="u-muted">Sources</span><br /><strong>📡 {sourceCount + monitorCount}</strong></div>
        <div><span className="u-muted">Created</span><br /><strong>{formatShortDate(project.createdAt)}</strong></div>
      </div>

      <div className="s-22305827">
        <span className="u-muted s-338ea2e9">
          {project.appId || 'slack'}
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            data-testid={`card-trash-${project.id}`}
            title="Move to 7-day Trash"
            onClick={() => void useDashboardStore.getState().upsertProject(markCardTrashed(project, 'user'))}
            className="u-bd u-s1 u-muted s-3d80be8b"
          >
            🗑️
          </button>
          <button
            type="button"
            data-testid={`card-edit-${project.id}`}
            onClick={() => setEditing(true)}
            className="u-bd u-s1 u-text s-3d80be8b"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => selectProjectFromNavbar(project.id, project.profileId)}
            className="u-bd-accent-soft u-wash-accent u-text s-3d80be8b"
          >
            Open Card →
          </button>
        </div>
      </div>
      {editing ? <CardQuickEditModal project={project} onClose={() => setEditing(false)} /> : null}
    </div>
  )
}
