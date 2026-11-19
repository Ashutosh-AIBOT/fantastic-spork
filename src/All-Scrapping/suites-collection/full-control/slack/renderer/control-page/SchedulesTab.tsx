// Schedules tab of the Slack control page: the schedule section (injected by the core) wired to the hook handlers.
import React from 'react'

import type { WorkspaceControlModalCtx } from './useControlModal'

export function SchedulesTab({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { scheduleEnabled, intervalMinutes, savingSchedule, manualSyncing, handleUpdateSchedule, handleManualScrapeNow, host } = c
  const WorkspaceSchedulesSection = host.SchedulesSection
  return (
    <>
      <WorkspaceSchedulesSection
        scheduleEnabled={scheduleEnabled}
        intervalMinutes={intervalMinutes}
        savingSchedule={savingSchedule}
        manualSyncing={manualSyncing}
        onManualScrapeNow={() => void handleManualScrapeNow()}
        onUpdateSchedule={(enabled, minutes) => void handleUpdateSchedule(enabled, minutes)}
      />
    </>
  )
}
