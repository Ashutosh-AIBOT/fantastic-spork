import React from 'react'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import { selectProjectFromNavbar } from '../../../layout/navbar-project'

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
  accent,
  profileName
}: {
  project: DashboardProject
  index: number
  icon: string
  cleanTitle: string
  accent: string
  profileName: string
}): React.JSX.Element {
  const enabledPowers = Object.values(project.powers ?? {}).filter((pw) => pw?.enabled).length
  const sourceCount = project.sources?.length ?? 0
  const monitorCount = project.monitors?.length ?? 0
  const statusLabel = project.workflowStatus ? project.workflowStatus.replace(/_/g, ' ') : 'active'

  return (
    <div
      data-testid={`card-type-item-${project.id}`}
      style={{
        padding: '16px 18px',
        borderRadius: 12,
        background: 'rgba(15, 23, 42, 0.78)',
        border: `1px solid rgba(${accent}, 0.32)`,
        boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
        display: 'grid',
        gap: 12
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            padding: '3px 9px',
            borderRadius: 99,
            background: `rgba(${accent}, 0.16)`,
            color: `rgb(${accent})`,
            border: `1px solid rgba(${accent}, 0.3)`
          }}
        >
          {icon} #{String(index + 1).padStart(2, '0')} · {cleanTitle}
        </span>
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: '2px 8px',
            borderRadius: 99,
            background: 'rgba(34, 197, 94, 0.12)',
            color: '#86efac',
            textTransform: 'capitalize'
          }}
        >
          {statusLabel}
        </span>
      </div>

      <div style={{ display: 'grid', gap: 4 }}>
        <div style={{ fontSize: 17, fontWeight: 800, color: '#f8fafc' }}>{project.name}</div>
        <div style={{ fontSize: 12, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          👤 {profileName}
        </div>
        {project.clientName && project.clientName !== project.name ? (
          <div style={{ fontSize: 12, color: '#cbd5e1' }}>🏢 Client: {project.clientName}</div>
        ) : null}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 8,
          padding: '8px 10px',
          borderRadius: 8,
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.06)',
          fontSize: 11.5,
          color: '#cbd5e1'
        }}
      >
        <div><span style={{ color: '#64748b' }}>Powers</span><br /><strong>⚡ {enabledPowers}</strong></div>
        <div><span style={{ color: '#64748b' }}>Sources</span><br /><strong>📡 {sourceCount + monitorCount}</strong></div>
        <div><span style={{ color: '#64748b' }}>Created</span><br /><strong>{formatShortDate(project.createdAt)}</strong></div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em' }}>
          {project.appId || 'slack'}
        </span>
        <button
          type="button"
          onClick={() => selectProjectFromNavbar(project.id, project.profileId)}
          style={{
            padding: '7px 14px',
            borderRadius: 8,
            border: `1px solid rgba(${accent}, 0.45)`,
            background: `rgba(${accent}, 0.18)`,
            color: '#f8fafc',
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Open Card →
        </button>
      </div>
    </div>
  )
}
