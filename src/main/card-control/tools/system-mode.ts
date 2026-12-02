import { BASE_CARD_LEVELS, type CardLevelId } from '../../../shared/card-levels'
import { LEVEL_SYSTEM_SCHEDULES } from '../../../shared/system-mode'
import { getSystemModeService } from '../../system-mode'
import type { CardTool } from '../types'

/** Card MCP tools allowing any connected agent (L2–L12) to inspect, pause/resume, and trigger System Mode schedules. */
export function systemModeTools(): CardTool[] {
  const needSvc = () => {
    const service = getSystemModeService()
    if (!service) throw new Error('System Mode service is not ready yet.')
    return service
  }
  return [
    {
      name: 'system_mode_level_schedules',
      title: 'List card level system schedules',
      tier: 'read',
      cardPack: true,
      description: 'Returns the cosmic level (L1–L12) system schedules for this card and its live queue status.',
      input: { type: 'object', properties: { level: { type: 'string', description: 'Optional CardLevelId (L1..L12)' } } },
      run: async (args, ctx) => {
        const lvl = ((args.level as string) || ctx.card?.level || 'L11') as CardLevelId
        const blueprint = BASE_CARD_LEVELS[lvl]
        const state = needSvc().getState(ctx.personId)
        const cardTasks = state.queue.filter((t) => t.level === lvl || (ctx.card?.id && t.cardId === ctx.card.id))
        return { level: lvl, title: blueprint?.title ?? lvl, schedules: LEVEL_SYSTEM_SCHEDULES[lvl] ?? [], queueTasks: cardTasks }
      }
    },
    {
      name: 'system_mode_status',
      title: 'Get System Mode status & 2h-2h30m delta log',
      tier: 'read',
      cardPack: true,
      description: 'Returns live System Mode status, Earthly Identity scan state, resume gap, queue tasks, and today’s 2h-2h30m delta entries.',
      input: { type: 'object', properties: {} },
      run: async (_args, ctx) => needSvc().getState(ctx.personId)
    },
    {
      name: 'system_mode_run_queue',
      title: 'Run System Mode queue (Identity-first, non-blocking)',
      tier: 'act',
      cardPack: true,
      description: 'Runs due and deferred System Mode tasks for this profile/card via Xomni.',
      input: { type: 'object', properties: {} },
      run: async (_args, ctx) => needSvc().runQueue(ctx.personId)
    },
    {
      name: 'system_mode_run_delta',
      title: 'Run 2h-2h30m progress delta analysis now',
      tier: 'act',
      cardPack: true,
      description: 'Computes point-wise improvements since the last analysis timestamp across connected cards.',
      input: { type: 'object', properties: {} },
      run: async (_args, ctx) => needSvc().runDelta(ctx.personId, 'manual')
    },
    {
      name: 'system_mode_set_enabled',
      title: 'Enable or pause a card System Mode schedule',
      tier: 'act',
      cardPack: true,
      description: 'Enables or pauses a specific System Mode schedule task by taskId.',
      input: {
        type: 'object',
        properties: { taskId: { type: 'string' }, enabled: { type: 'boolean' } },
        required: ['taskId', 'enabled']
      },
      run: async (args, ctx) => needSvc().setTaskEnabled(ctx.personId, String(args.taskId ?? ''), Boolean(args.enabled))
    }
  ]
}
