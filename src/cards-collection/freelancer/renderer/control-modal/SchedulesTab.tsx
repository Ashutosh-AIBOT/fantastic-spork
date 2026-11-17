import React from 'react'
import { WorkspaceSchedulesSection } from '../control/WorkspaceSchedulesSection'

import type { WorkspaceControlModalCtx } from './useControlModal'

export function SchedulesTab({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { scheduleEnabled, intervalMinutes, savingSchedule, manualSyncing, handleUpdateSchedule, handleManualScrapeNow } = c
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
