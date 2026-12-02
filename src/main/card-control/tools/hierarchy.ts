import { BASE_CARD_LEVELS, CARD_LEVEL_IDS } from '../../../shared/card-levels'
import { LEVEL_SYSTEM_SCHEDULES } from '../../../shared/system-mode'
import { getSystemModeService } from '../../system-mode'
import type { CardTool } from '../types'

/** Whole-hierarchy controller tools for L7 (Observer) and L8 (Identity) MCP sessions. */
export function hierarchyTools(): CardTool[] {
  return [
    {
      name: 'hierarchy_overview',
      title: 'Inspect whole hierarchy under this controller',
      tier: 'read',
      cardPack: true,
      description: 'Lists every descendant card level (L7..L12 or L8..L12), its System Mode schedules, and live queue status under this Observer or Identity controller.',
      input: { type: 'object', properties: {} },
      run: async (_args, ctx) => {
        const startLevel = ctx.card?.level ?? 'L8'
        const startIdx = CARD_LEVEL_IDS.indexOf(startLevel)
        const levels = CARD_LEVEL_IDS.slice(Math.max(0, startIdx)).map((lvl) => ({
          level: lvl,
          title: BASE_CARD_LEVELS[lvl].title,
          schedules: LEVEL_SYSTEM_SCHEDULES[lvl] ?? []
        }))
        const sys = getSystemModeService()?.getState(ctx.personId) ?? null
        return { controllerRole: ctx.card?.hierarchy ?? 'standard', rootCardId: ctx.card?.id ?? ctx.personId, rootLevel: startLevel, levels, systemMode: sys }
      }
    },
    {
      name: 'hierarchy_run_all_schedules',
      title: 'Run all schedules across this hierarchy',
      tier: 'act',
      cardPack: true,
      description: 'Executes due System Mode schedules and 2h-2h30m delta analysis across all cards under this Observer or Identity controller.',
      input: { type: 'object', properties: {} },
      run: async (_args, ctx) => {
        const svc = getSystemModeService()
        if (!svc) throw new Error('System Mode service is not ready yet.')
        const queueState = await svc.runQueue(ctx.personId)
        return svc.runDelta(ctx.personId, 'manual').then((deltaState) => ({
          controllerRole: ctx.card?.hierarchy ?? 'standard',
          queueCount: queueState.queue.length,
          earthScan: deltaState.earthScan,
          todayDeltas: deltaState.deltasByDate[deltaState.todayDate] ?? []
        }))
      }
    }
  ]
}
