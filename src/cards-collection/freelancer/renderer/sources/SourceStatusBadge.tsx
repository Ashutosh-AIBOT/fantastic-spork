import React from 'react'
import type { ProjectSourceStatus } from '../../../../shared/dashboard-contract'

interface SourceStatusBadgeProps {
  status: ProjectSourceStatus
  lastReadAt?: string
}

export const SourceStatusBadge: React.FC<SourceStatusBadgeProps> = ({ status, lastReadAt }) => {
  const config: Record<ProjectSourceStatus, { label: string; bg: string; color: string; border: string }> = {
    connected: {
      label: 'Connected',
      bg: 'color-mix(in srgb, var(--success) 12%, transparent)',
      color: 'var(--success)',
      border: 'color-mix(in srgb, var(--success) 30%, transparent)'
    },
    'needs-login': {
      label: 'Needs Login',
      bg: 'color-mix(in srgb, var(--danger) 12%, transparent)',
      color: 'var(--danger)',
      border: 'color-mix(in srgb, var(--danger) 30%, transparent)'
    },
    challenge: {
      label: 'Action Required',
      bg: 'color-mix(in srgb, var(--warning) 12%, transparent)',
      color: 'var(--warning)',
      border: 'color-mix(in srgb, var(--warning) 30%, transparent)'
    },
    'adapter-broken': {
      label: 'Format Changed',
      bg: 'color-mix(in srgb, var(--danger) 12%, transparent)',
      color: 'var(--danger)',
      border: 'color-mix(in srgb, var(--danger) 30%, transparent)'
    },
    paused: {
      label: 'Paused',
      bg: 'rgba(156, 163, 175, 0.12)',
      color: 'var(--text-muted)',
      border: 'rgba(156, 163, 175, 0.3)'
    },
    running: {
      label: 'Reading...',
      bg: 'color-mix(in srgb, var(--accent) 12%, transparent)',
      color: 'var(--accent-text)',
      border: 'color-mix(in srgb, var(--accent) 30%, transparent)'
    }
  }

  const { label, bg, color, border } = config[status] ?? config.connected

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '2px 8px',
        borderRadius: 12,
        backgroundColor: bg,
        border: `1px solid ${border}`,
        fontSize: 11,
        fontWeight: 600,
        color
      }}
      title={lastReadAt ? `Last read: ${new Date(lastReadAt).toLocaleString()}` : undefined}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          backgroundColor: color
        }}
      />
      {label}
    </div>
  )
}
