import React from 'react'
import type { DashboardProject } from '../../../shared/dashboard-contract'
import AgentChatPanel from './AgentChatPanel'

interface XomniSidebarPanelProps {
  project: DashboardProject | null
  onClose: () => void
  onToggleSidebar?: () => void
  onOpenFull?: () => void
  onOpenControl?: (sourceId?: string) => void
}

export const XomniSidebarPanel: React.FC<XomniSidebarPanelProps> = ({
  project,
  onClose,
  onToggleSidebar,
  onOpenFull,
  onOpenControl
}) => {
  return (
    <aside
      className="sidebar xomni-sidebar-panel flex flex-col w-full h-full bg-[#16171d] overflow-hidden"
      aria-label="Xomni Agent Sidebar"
      style={{ padding: 0 }}
    >
      <div className="flex-1 w-full min-h-0 overflow-hidden relative">
        {project ? (
          <AgentChatPanel
            key={project.id}
            projectName={project.name || project.teamName || 'Project'}
            projectId={project.id}
            mode="project"
            sources={project.sources}
            onBack={onClose}
            onToggleSidebar={onToggleSidebar}
            onOpenFull={onOpenFull}
            onOpenControl={onOpenControl}
          />
        ) : (
          <div className="xomni-panel-empty">
            <div className="xomni-empty-orb">🤖</div>
            <h3 className="xomni-empty-title">No Project Card Selected</h3>
            <p className="xomni-empty-sub">
              Select or open a project card to chat with its Xomni agent.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
              Browse Projects
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
export default XomniSidebarPanel
