import type { PlanTask } from './day-plan'
/** What the day brain page sees (the app's view of main/day-brain). */
export interface DayBrainView { enabled: boolean; time: string; engine: 'hermes' | 'agy' | 'claude' | 'openclaw'; maxRunsPerDay: number; date: string; runs: number; running: boolean; waiting?: string; lastError?: string; draft: { date: string; createdAt: string; engine: string; text: string; tasks: PlanTask[] } | null }
export type DayBrainActReq = { action: 'enable'; on: boolean } | { action: 'setTime'; time: string } | { action: 'setEngine'; engine: DayBrainView['engine'] } | { action: 'runNow' } | { action: 'discard' }
