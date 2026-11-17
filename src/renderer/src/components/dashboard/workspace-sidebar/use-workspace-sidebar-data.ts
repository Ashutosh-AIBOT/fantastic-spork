// State and derived lists of the workspace sidebar. The sections only draw.
import type { WorkspaceSidebarProps } from './sidebar-props'
import { useSidebarCardState } from './use-sidebar-card-state'
import { useSidebarLists } from './use-sidebar-lists'

export type { WorkspaceSidebarProps }

export function useWorkspaceSidebarData(props: WorkspaceSidebarProps) {
  const a = useSidebarCardState(props)
  const b = useSidebarLists(a)
  return { ...a, ...b }
}

export type SidebarData = ReturnType<typeof useWorkspaceSidebarData>
