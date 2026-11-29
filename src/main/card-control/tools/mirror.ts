import { isDay, localDay } from '../../../shared/report-centre'
import type { CardControlDeps } from '../deps'
import type { CardTool, ToolContext } from '../types'

const need = (d: CardControlDeps): NonNullable<CardControlDeps['mirror']> => { if (!d.mirror) throw new Error('The Mirror is not ready yet.'); return d.mirror }
const by = (ctx: ToolContext): string => ctx.caller.replace(/^mcp:/, '').slice(0, 40) || 'agent'

/** Orbit Mirror for agents: read the analysis of a day (digest, findings, improvements with status), run an analysis, and mark an improvement doing / done. */
export function mirrorTools(d: CardControlDeps): CardTool[] {
  return [
    { name: 'analysis_today', title: "Read a day's analysis", tier: 'read', cardPack: true, description: 'The Orbit Mirror analysis of a day (default: the latest): the digest (events per hour, errors with their time and card, gaps, window changes, agents), the findings and a summary. day is YYYY-MM-DD.', input: { type: 'object', properties: { day: { type: 'string', maxLength: 10 } } }, run: async (a, ctx) => need(d).state(ctx.personId, isDay(a.day) ? a.day : undefined) },
    { name: 'analysis_improvements', title: 'Suggested improvements and their status', tier: 'read', cardPack: true, description: 'Every suggested improvement with status (new, doing, done, ignored), who should do it, the evidence, and when it was added or last changed. Check this before doing a fix: if it is done, do not do it again.', input: { type: 'object', properties: { status: { type: 'string', enum: ['new', 'doing', 'done', 'ignored'] } } }, run: async (a, ctx) => need(d).state(ctx.personId).improvements.filter((i) => !a.status || i.status === a.status) },
    { name: 'analysis_history', title: 'Days that were analysed', tier: 'read', cardPack: true, description: 'The days that have an analysis, newest first.', input: { type: 'object', properties: {} }, run: async (_a, ctx) => need(d).state(ctx.personId).days },
    { name: 'analysis_run', title: 'Analyse a day now', tier: 'act', cardPack: true, description: 'Build the digest of a day (default today), find what stands out and add improvements. Rules cost no tokens; with agent true one agent call adds a summary and advice.', input: { type: 'object', properties: { day: { type: 'string', maxLength: 10 }, agent: { type: 'boolean' } } }, run: async (a, ctx) => need(d).run(ctx.personId, isDay(a.day) ? a.day : localDay(Date.now()), a.agent === true) },
    { name: 'analysis_mark', title: 'Mark an improvement doing, done or ignored', tier: 'write', cardPack: true, description: 'Set the status of an improvement (find its id with analysis_improvements) and add a short note of what you did. The time is recorded.', input: { type: 'object', required: ['id', 'status'], properties: { id: { type: 'string', maxLength: 40 }, status: { type: 'string', enum: ['new', 'doing', 'done', 'ignored'] }, note: { type: 'string', maxLength: 400 } } }, run: async (a, ctx) => need(d).mark(ctx.personId, String(a.id), a.status as 'done', typeof a.note === 'string' ? a.note : undefined, by(ctx)) }
  ]
}
