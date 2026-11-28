import React from 'react'
import { useDashboardSettingsHubView } from './dashboard-settings-hub-view/useDashboardSettingsHubView'
import { DashboardSettingsHubViewAddPlatformPanel1 } from './dashboard-settings-hub-view/DashboardSettingsHubViewAddPlatformPanel1'
export * from './dashboard-settings-hub-view/parts'
import { DashboardSettingsHubViewProps } from './dashboard-settings-hub-view/parts'

export const DashboardSettingsHubView: React.FC<DashboardSettingsHubViewProps> = (props) => {
  const c = useDashboardSettingsHubView(props)
  const { open, onClose } = c
  if (!open) return null
  return (
    <div
      className="add-platform-backdrop s-4da7a79c"
      data-testid="dashboard-settings-hub-view"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <DashboardSettingsHubViewAddPlatformPanel1 c={c} />
    </div>
  )
}
