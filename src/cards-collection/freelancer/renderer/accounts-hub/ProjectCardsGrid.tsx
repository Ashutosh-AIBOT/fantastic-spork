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
            background: 'rgba(15, 23, 42, 0.25)',
            border: '1px dashed rgba(255, 255, 255, 0.08)',
            borderRadius: '8px',
            color: '#64748b',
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
                  background: 'rgba(15, 23, 42, 0.5)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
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
                      <h5 style={{ margin: 0, fontSize: '14.5px', fontWeight: 600, color: '#f8fafc' }}>
                        {cardLabel(project)}
                      </h5>
                      {(project.hiddenInSidebar || status === 'removed') && (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 650,
                            color: '#f59e0b',
                            background: 'rgba(245, 158, 11, 0.15)',
                            border: '1px solid rgba(245, 158, 11, 0.35)',
                            padding: '1px 6px',
                            borderRadius: '4px'
                          }}
                        >
                          🚫 Hidden from sidebar
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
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
                            ? '1px solid #10b981'
                            : status === 'stopped'
                              ? '1px solid #f59e0b'
                              : status === 'removed'
                                ? '1px solid #ef4444'
                                : '1px solid #8b5cf6',
                        background:
                          status === 'active'
                            ? 'rgba(16, 185, 129, 0.12)'
                            : status === 'stopped'
                              ? 'rgba(245, 158, 11, 0.12)'
                              : status === 'removed'
                                ? 'rgba(239, 68, 68, 0.12)'
                                : 'rgba(139, 92, 246, 0.12)',
                        color:
                          status === 'active'
                            ? '#34d399'
                            : status === 'stopped'
                              ? '#fbbf24'
                              : status === 'removed'
                                ? '#f87171'
                                : '#a78bfa'
                      }}
                    >
                      <option value="active" style={{ background: '#0f172a', color: '#fff' }}>🟢 Active</option>
                      <option value="stopped" style={{ background: '#0f172a', color: '#fff' }}>⏸️ Stopped</option>
                      <option value="removed" style={{ background: '#0f172a', color: '#fff' }}>🚫 Removed (Client Stop)</option>
                      <option value="completed" style={{ background: '#0f172a', color: '#fff' }}>✅ Completed</option>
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
                        background: 'rgba(239, 68, 68, 0.08)',
                        border: '1px solid rgba(239, 68, 68, 0.25)',
                        color: '#f87171',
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
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '11.5px', color: '#64748b' }}>
                  <span>Channels:</span>
                  {project.monitors.map((m) => (
                    <span
                      key={m.channelId}
                      style={{
                        background: 'rgba(255, 255, 255, 0.05)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        color: '#cbd5e1'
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
