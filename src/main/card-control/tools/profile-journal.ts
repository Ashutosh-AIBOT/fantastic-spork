import type { CardControlDeps } from '../deps'
import type { CardTool, ToolContext } from '../types'

type Line = { kind: 'goal' | 'target'; title: string; detail?: string } | null
const str = (v: unknown, n = 120): string => (typeof v === 'string' ? v.slice(0, n) : '')
const lineOf = (name: string, a: Record<string, unknown>, res: unknown): Line => {
  if (name === 'set_life_goal') return { kind: 'goal', title: a.reset === true ? 'Life goal reset to the default' : `Life goal set: ${str(a.headline, 100)}` }
  if (name === 'update_profile_stage') { const r = res as { stage?: number; target?: string; status?: string; due?: string }; return { kind: 'goal', title: `Stage ${r.stage ?? a.stage} updated: ${r.status ?? ''}${r.target ? ` · ${r.target}` : ''}`.trim(), detail: r.due ? `due ${r.due}` : undefined } }
  if (name === 'set_profile_fields') {
    const keys = ((res as { applied?: Array<{ key: string }> }).applied ?? []).map((x) => x.key).filter((k) => k.startsWith('stage.') || k.startsWith('goal.'))
    return keys.length ? { kind: 'goal', title: `${keys.length} goal/stage field${keys.length === 1 ? '' : 's'} changed`, detail: keys.join(', ').slice(0, 300) } : null
  }
  if (name === 'add_card_entry' && a.kind === 'target') { const d = (a.data ?? {}) as Record<string, unknown>; return { kind: 'target', title: `Target added: ${str(d.title) || 'untitled'}`, detail: str(d.deadline) ? `deadline ${str(d.deadline)}` : undefined } }
  if (name === 'save_my_goals_plan') { const r = res as { currentVersion?: number }; return { kind: 'goal', title: `MyGoals plan saved (v${r.currentVersion ?? '?'})`, detail: str(a.changeNote, 120) || undefined } }
  if (name === 'log_my_goals_day_result') { const r = res as { date?: string; status?: string; score?: number }; return { kind: 'goal', title: `MyGoals ${r.date ?? str(a.date)} logged: ${r.status ?? str(a.status)}`, detail: typeof r.score === 'number' ? `score ${r.score}/100` : undefined } }
  return null
}

/** Goal and target changes an agent makes through the card tools also go to the Report Centre journal, so the owner sees them on Xomni Work and Goals progress. A journal failure never fails the tool. */
export function withJournal(d: CardControlDeps, tools: CardTool[]): CardTool[] {
  return tools.map((t) => (['set_life_goal', 'update_profile_stage', 'set_profile_fields', 'add_card_entry', 'save_my_goals_plan', 'log_my_goals_day_result'].includes(t.name)
    ? { ...t, run: async (a: Record<string, unknown>, ctx: ToolContext) => {
      const res = await t.run(a, ctx)
      try { const l = lineOf(t.name, a, res); if (l) d.report?.record({ ...l, status: 'info', cardId: ctx.card?.id ?? `vp-${ctx.personId.replace(/^vp-person-/, '')}-card-profilehome` }, ctx.caller.replace(/^mcp:/, '')) } catch { /* the journal is a convenience */ }
      return res
    } }
    : t))
}
