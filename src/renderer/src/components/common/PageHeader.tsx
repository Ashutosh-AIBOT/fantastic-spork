import React from 'react'

export interface PageHeaderProps {
  icon: React.ReactNode
  title: React.ReactNode
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  titleTestId?: string
}

/** Shared editorial PageHeader primitive: 40px SVG icon tile + Source Serif 4 heading + optional subtitle & actions. */
export function PageHeader({ icon, title, subtitle, actions, titleTestId }: PageHeaderProps): React.JSX.Element {
  return (
    <header className="page-header">
      <span className="icon-tile" aria-hidden="true">{icon}</span>
      <div style={{ flex: '1 1 0', minWidth: 0 }}>
        <h1 data-testid={titleTestId} style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>
          {title}
        </h1>
        {subtitle ? (
          <p className="u-muted" style={{ margin: '2px 0 0', fontSize: 13 }}>
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? <div className="actions">{actions}</div> : null}
    </header>
  )
}
