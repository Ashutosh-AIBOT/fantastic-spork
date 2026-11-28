import type { ProjectWorkflowStatus } from '../../../../shared/dashboard-contract'
import type { AccountsManagementModalCtx } from './useAccountsHub'
import { cardLabel } from '../../../../shared/card-label'

export function ProjectCardsGrid({ c }: { c: AccountsManagementModalCtx }): React.JSX.Element | null {
  const { projectStatusFilter, setDeleteTarget, filteredProjects, handleUpdateProjectStatus, handleToggleCardSidebarVisibility } = c
  return (
    <>
      {filteredProjects.length === 0 ? (
        <div
          style={{
            padding: '32px',
            textAlign: 'center',
            background: 'var(--surface-1)',
            border: '1px dashed var(--border)',
            borderRadius: '8px',
            color: 'var(--text-muted)',
            fontSize: '13px'
          }}
        >
          No projects currently under the &quot;{projectStatusFilter}&quot; filter.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '14px' }}>
          {filteredProjects.map((project) => {
            const status: ProjectWorkflowStatus = project.workflowStatus || 'active'
            return (
              <div
                key={project.id}
                style={{
                  background: 'var(--surface-1)',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <h5 style={{ margin: 0, fontSize: '14.5px', fontWeight: 600, color: 'var(--text)' }}>
                        {cardLabel(project)}
                      </h5>
                      {(project.hiddenInSidebar || status === 'removed') && (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 650,
                            color: 'var(--warning)',
                            background: 'color-mix(in srgb, var(--warning) 15%, transparent)',
                            border: '1px solid color-mix(in srgb, var(--warning) 35%, transparent)',
                            padding: '1px 6px',
                            borderRadius: '4px'
                          }}
                        >
                          🚫 Hidden from sidebar
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {project.system ? project.clientName : `Client: ${project.clientName} • ${project.teamName || 'Workspace'}`}
                    </div>
                  </div>
            
                  {/* Interactive Workflow Status Selector, Sidebar Toggle & Delete */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className={`btn ${project.hiddenInSidebar || status === 'removed' ? 'primary' : 'ghost'} btn-sm`}
                      style={{ fontSize: '11px', padding: '4px 8px' }}
                      onClick={() => void handleToggleCardSidebarVisibility(project)}
                      title={project.hiddenInSidebar || status === 'removed' ? 'Show in left sidebar' : 'Hide from left sidebar'}
                    >
                      {project.hiddenInSidebar || status === 'removed' ? '👁 Show in sidebar' : '🚫 Hide in sidebar'}
                    </button>
                    <select
                      value={status}
                      onChange={(e) =>
                        void handleUpdateProjectStatus(project, e.target.value as ProjectWorkflowStatus)
                      }
                      style={{
                        fontSize: '11px',
                        fontWeight: 650,
                        padding: '4px 8px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        border:
                          status === 'active'
                            ? '1px solid var(--success)'
                            : status === 'stopped'
                              ? '1px solid var(--warning)'
                              : status === 'removed'
                                ? '1px solid var(--danger)'
                                : '1px solid var(--accent)',
                        background:
                          status === 'active'
                            ? 'color-mix(in srgb, var(--success) 12%, transparent)'
                            : status === 'stopped'
                              ? 'color-mix(in srgb, var(--warning) 12%, transparent)'
                              : status === 'removed'
                                ? 'color-mix(in srgb, var(--danger) 12%, transparent)'
                                : 'color-mix(in srgb, var(--accent) 12%, transparent)',
                        color:
                          status === 'active'
                            ? 'var(--success)'
                            : status === 'stopped'
                              ? 'var(--warning)'
                              : status === 'removed'
                                ? 'var(--danger)'
                                : 'var(--accent-text)'
                      }}
                    >
                      <option value="active" style={{ background: 'var(--surface-1)', color: 'var(--text)' }}>🟢 Active</option>
                      <option value="stopped" style={{ background: 'var(--surface-1)', color: 'var(--text)' }}>⏸️ Stopped</option>
                      <option value="removed" style={{ background: 'var(--surface-1)', color: 'var(--text)' }}>🚫 Removed (Client Stop)</option>
                      <option value="completed" style={{ background: 'var(--surface-1)', color: 'var(--text)' }}>✅ Completed</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget({
                          type: 'card',
                          card: {
                            id: project.id,
                            name: project.name || project.teamName || 'Card',
                            clientName: project.clientName,
                            teamName: project.teamName,
                            channelCount: project.monitors?.length ?? 0
                          }
                        })
                      }}
                      title={`Delete card "${cardLabel(project)}"`}
                      style={{
                        background: 'color-mix(in srgb, var(--danger) 8%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--danger) 25%, transparent)',
                        color: 'var(--danger)',
                        padding: '4px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px',
                        transition: 'all 0.12s ease'
                      }}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
            
                {/* Monitors / Channels list */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                  <span>Channels:</span>
                  {project.monitors.map((m) => (
                    <span
                      key={m.channelId}
                      style={{
                        background: 'var(--surface-2)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      #{m.channelName}
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
