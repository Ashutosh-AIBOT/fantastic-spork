import React from 'react'
import { ProfileIdentityBar } from './ProfileIdentityBar'
import { ProjectCardsGrid } from './ProjectCardsGrid'

import type { AccountsManagementModalCtx } from './useAccountsHub'

export function ProfileWorkspaceView({ c }: { c: AccountsManagementModalCtx }): React.JSX.Element | null {
  const { onClose, onNewProject, activeSection, projectStatusFilter, setProjectStatusFilter, currentProfile, profileProjects, projectMetrics } = c
  return (
    <>
      {activeSection === 'individual' && currentProfile && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          {/* Profile Identity & Quick Bar */}
          <ProfileIdentityBar c={c} />
      
          {/* Section: Project Cards & Lifecycle Filters */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: 'var(--text)' }}>
                  Project Cards ({profileProjects.length})
                </h4>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                  Manage card workflow status and filter active vs stopped or archived projects.
                </p>
              </div>
      
              {/* Filter Pills & Add Project */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {onNewProject && (
                  <button
                    type="button"
                    className="btn primary btn-sm"
                    onClick={() => {
                      onClose()
                      onNewProject()
                    }}
                    style={{ fontSize: '11.5px', padding: '4px 10px', background: 'var(--accent)' }}
                  >
                    + New Project
                  </button>
                )}
                <div
                  style={{
                    display: 'flex',
                    gap: '4px',
                    background: 'var(--surface-2)',
                    padding: '3px',
                    borderRadius: '8px',
                    border: '1px solid var(--border)'
                  }}
                >
                  {(
                    [
                      ['all', `All (${projectMetrics.all})`],
                      ['active', `🟢 Active (${projectMetrics.active})`],
                      ['stopped', `⏸️ Stopped (${projectMetrics.stopped})`],
                      ['archived', `📦 Archived (${projectMetrics.archived})`]
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setProjectStatusFilter(key)}
                      style={{
                        padding: '5px 10px',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        borderRadius: '6px',
                        border: projectStatusFilter === key ? '1px solid var(--accent)' : '1px solid transparent',
                        background: projectStatusFilter === key ? 'color-mix(in srgb, var(--accent) 22%, transparent)' : 'transparent',
                        color: projectStatusFilter === key ? 'var(--text)' : 'var(--text-muted)',
                        cursor: 'pointer',
                        transition: 'all 0.12s ease'
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
      
            {/* Filtered Project Cards Grid */}
            <ProjectCardsGrid c={c} />
          </div>
        </div>
      )}
    </>
  )
}
