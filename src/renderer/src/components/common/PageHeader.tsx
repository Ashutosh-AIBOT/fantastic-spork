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
      <div className="s-6c9f0cb1">
        <h1 data-testid={titleTestId} className="s-febf4dca">
          {title}
        </h1>
        {subtitle ? (
          <p className="u-muted s-dbbc2377">
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions ? <div className="actions">{actions}</div> : null}
    </header>
  )
}
