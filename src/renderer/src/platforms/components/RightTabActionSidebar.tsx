import React from 'react'
import { RightSidebarCollapsedRail } from './RightSidebarCollapsedRail'
import { useRightTabActionSidebar } from './right-tab-action-sidebar/useRightTabActionSidebar'
import { RightTabActionSidebardiv1 } from './right-tab-action-sidebar/RightTabActionSidebardiv1'
import { RightTabActionSidebardiv2 } from './right-tab-action-sidebar/RightTabActionSidebardiv2'
import { RightTabActionSidebarRightSidebarStickyFooter3 } from './right-tab-action-sidebar/RightTabActionSidebarRightSidebarStickyFooter3'
export * from './right-tab-action-sidebar/parts'
import { RightTabActionSidebarProps } from './right-tab-action-sidebar/parts'

export const RightTabActionSidebar: React.FC<RightTabActionSidebarProps> = (props) => {
  const c = useRightTabActionSidebar(props)
  const { onOpenAddPower, open, onToggleOpen, activeTabTitle, projectName, isDashboard, onOpenDashboardSettings, onOpenDashboardEdit, onOpenProjectSettings, onOpenProjectObservability, onOpenProjectCardLogs, onOpenTabObservability, width, setActiveView, handlePointerDown, platformIcon, resolvedAgentTitle, railBtnStyle } = c
  if (!open) {
    return (
      <RightSidebarCollapsedRail
        onToggleOpen={onToggleOpen}
        onSelectView={(view) => setActiveView(view)}
        activeTabTitle={activeTabTitle}
        platformIcon={platformIcon}
        resolvedAgentTitle={resolvedAgentTitle}
        projectName={projectName}
        isDashboard={isDashboard}
        onOpenDashboardEdit={onOpenDashboardEdit}
        onOpenDashboardSettings={onOpenDashboardSettings}
        onOpenProjectSettings={onOpenProjectSettings}
        onOpenProjectCardLogs={onOpenProjectCardLogs}
        onOpenProjectObservability={onOpenProjectObservability}
        onOpenAddPower={onOpenAddPower}
        onOpenTabObservability={onOpenTabObservability}
        railBtnStyle={railBtnStyle}
      />
    )
  }
  return (
    <aside
      className="right-tab-action-sidebar is-expanded"
      style={{ width }}
      aria-label="Tab Actions and Tools Sidebar"
    >
      {/* Drag resize handle on left border */}
      <div
        className="sidebar-resizer-handle-left"
        onPointerDown={handlePointerDown}
        title="Drag to resize sidebar"
      />

      {/* Header with Active View Title, Optional Settings Link & Close Button */}
      <RightTabActionSidebardiv1 c={c} />

      {/* Content Area */}
      <RightTabActionSidebardiv2 c={c} />

      {/* Sticky Footer: Project Settings & Workspace Re-auth (Platform Tabs Only) */}
      <RightTabActionSidebarRightSidebarStickyFooter3 c={c} />
    </aside>
  )
}
