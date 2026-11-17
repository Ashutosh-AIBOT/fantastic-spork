// State for the Schedules tab: enabled flag, interval, engine and busy flags.
import { useEffect, useState } from 'react'
import type { ProjectSource } from '../../../../../shared/dashboard-contract'

export function useScheduleState(source: ProjectSource) {
  const [scheduleEnabled, setScheduleEnabled] = useState(source.scheduleEnabled ?? true)
  const [intervalMinutes, setIntervalMinutes] = useState<number>(source.scheduleIntervalMinutes ?? 15)
  const [scrapeEngine, setScrapeEngine] = useState<'direct_api' | 'browser'>(
    source.engineMode ?? 'direct_api'
  )
  const [savingSchedule, setSavingSchedule] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)

  // Sync state if source changes
  useEffect(() => {
    setScheduleEnabled(source.scheduleEnabled ?? true)
    setIntervalMinutes(source.scheduleIntervalMinutes ?? 15)
    setScrapeEngine(source.engineMode ?? 'direct_api')
  }, [source])

  return {
    scheduleEnabled,
    setScheduleEnabled,
    intervalMinutes,
    setIntervalMinutes,
    scrapeEngine,
    setScrapeEngine,
    savingSchedule,
    setSavingSchedule,
    isSyncing,
    setIsSyncing
  }
}
