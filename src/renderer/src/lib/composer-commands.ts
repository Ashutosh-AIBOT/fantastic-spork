import { MODES, type AnswerMode } from '../../../shared/answer-modes'
export interface SlashCommand {
  name: string
  syntax: string
  description: string
  icon: string
  category: 'Life Goal' | 'Stage 1' | 'MCP' | 'System' | 'Agents' | 'Session' | 'Mode'
}

/** The `/` items for the answer modes, in the fixed order: the four modes, /budget, then the tool shortcuts. */
export const MODE_COMMANDS: readonly SlashCommand[] = [
  ...MODES.map((m): SlashCommand => ({ name: m.id, syntax: m.slash, description: `${m.label}: ${m.about}`, icon: '◎', category: 'Mode' })),
  { name: 'budget', syntax: '/budget <30s|2m|1h> <question>', description: 'How long Deep or Timeline may think (default 3 min, at most 30 min)', icon: '⏱', category: 'Mode' },
  { name: 'api', syntax: '/api <question>', description: 'Toolkit: find a free public API for this', icon: '🔌', category: 'Mode' },
  { name: 'mcp', syntax: '/mcp <question>', description: 'Toolkit: find an MCP server for this (/mcp alone shows the app MCP server)', icon: '🧩', category: 'Mode' }
]

/** Items matching what was typed after `/`: prefix first, then substring; most recently used tool shortcuts first within their group. */
export function commandsFor(query: string, all: readonly SlashCommand[], recent: readonly string[] = []): SlashCommand[] {
  const q = query.replace(/^\//, '').toLowerCase().trim()
  const rank = (c: SlashCommand): number => (c.category === 'Mode' ? 0 : 1)
  const used = (c: SlashCommand): number => { const at = recent.indexOf(c.name); return at < 0 ? 99 : at }
  const hit = (c: SlashCommand): number => (!q ? 0 : c.name.startsWith(q) ? 0 : c.name.includes(q) || c.description.toLowerCase().includes(q) ? 1 : 2)
  return all.map((c, at) => ({ c, at })).filter((x) => hit(x.c) < 2)
    .sort((a, b) => rank(a.c) - rank(b.c) || hit(a.c) - hit(b.c) || (rank(a.c) === 0 && a.at >= 5 ? used(a.c) - used(b.c) : 0) || a.at - b.at).map((x) => x.c)
}
export type { AnswerMode }
