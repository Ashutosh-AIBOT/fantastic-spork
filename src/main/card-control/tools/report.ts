import { goalProgress, isDay, localDay, rollupDay, WORK_KINDS, WORK_STATUS } from '../../../shared/report-centre'
import type { CardControlDeps } from '../deps'
import type { CardTool, ToolContext } from '../types'

const need = (d: CardControlDeps): NonNullable<CardControlDeps['report']> => { if (!d.report) throw new Error('The Report Centre is not ready yet.'); return d.report }
const src = (ctx: ToolContext): string => ctx.caller.replace(/^mcp:/, '').slice(0, 40) || 'agent'
const cardOf = (ctx: ToolContext): string => ctx.card?.id ?? `vp-${ctx.personId.replace(/^vp-person-/, '')}-card-profilehome`

/** The Report Centre for agents: write what you did today, update a task, read any day and the goals' progress. Writes only the journal, never the card's own data. */
export function reportTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'report_work_log', title: 'Log work in the Report Centre', tier: 'write', cardPack: true,
      description: 'Write one line of what you did to the owner\'s Report Centre → Xomni Work page (today). kind: plan, task, scrape, cleanup, research, goal, target or note. For a task give a stable taskId and status open; update it later with report_task_update. Keep the title short and true: never log work you did not do.',
      input: { type: 'object', required: ['kind', 'title'], properties: { kind: { type: 'string', enum: [...WORK_KINDS] }, title: { type: 'string', maxLength: 200 }, detail: { type: 'string', maxLength: 2000 }, status: { type: 'string', enum: [...WORK_STATUS] }, taskId: { type: 'string', maxLength: 60 }, goalKey: { type: 'string', maxLength: 60 } } },
      run: async (a, ctx) => { const r = need(d).record({ ...a, cardId: cardOf(ctx) }, src(ctx)); if (!r.ok) throw new Error(r.error); return r.event }
    },
    {
      name: 'report_task_update', title: 'Mark a task done or missed', tier: 'write', cardPack: true,
      description: 'Set a task of today\'s plan to done, missed or open again. Find the taskId with report_work_day. The page shows the last status.',
      input: { type: 'object', required: ['taskId', 'status'], properties: { taskId: { type: 'string', maxLength: 60 }, status: { type: 'string', enum: ['open', 'done', 'missed'] }, note: { type: 'string', maxLength: 2000 }, day: { type: 'string', maxLength: 10 } } },
      run: async (a, ctx) => {
        const day = isDay(a.day) ? a.day : localDay(Date.now())
        const task = rollupDay(day, need(d).day(day)).tasks.find((t) => t.taskId === String(a.taskId))
        if (!task) throw new Error(`No task "${String(a.taskId)}" on ${day}. List them with report_work_day.`)
        const r = need(d).record({ kind: 'task', title: task.title, taskId: task.taskId, status: a.status, detail: a.note || task.detail, cardId: cardOf(ctx) }, src(ctx)); if (!r.ok) throw new Error(r.error); return r.event
      }
    },
    {
      name: 'report_work_day', title: 'Read a day of Xomni work', tier: 'read', cardPack: true,
      description: 'The tasks (with status), counts and events of one day (default today, format YYYY-MM-DD).',
      input: { type: 'object', properties: { day: { type: 'string', maxLength: 10 } } },
      run: async (a) => { const day = isDay(a.day) ? a.day : localDay(Date.now()); return rollupDay(day, need(d).day(day)) }
    },
    {
      name: 'report_work_days', title: 'Days that have a work journal', tier: 'read', cardPack: true,
      description: 'The days (newest first) the Report Centre has work for, up to 90 days back.',
      input: { type: 'object', properties: {} },
      run: async () => need(d).days()
    },
    {
      name: 'report_goals_progress', title: 'Life goal and stage progress', tier: 'read',
      description: 'The life goal, the 5 stages with target, due date, status and percent, the overall percent, and the goal changes agents logged in the last 30 days.',
      input: { type: 'object', properties: {} },
      run: async (_a, ctx) => { const p = await d.people.get(ctx.personId); return goalProgress(p.values, ctx.personId, need(d).recent(30)) }
    }
  ]
}
