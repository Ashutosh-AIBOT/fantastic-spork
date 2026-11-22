/**
 * The counting tool of the agents: how many workspaces, profiles, cards and websites there are, in total, in one workspace, one profile or one world, or one by one (each workspace, each profile).
 * It works on the live model the agent was just given (read from the stores for this very question), so nothing is stored or typed in: a card created a moment ago is in the next count.
 * It reads the question itself (no AI, no tokens) and answers with only what was asked; a question that is about anything else is not its question and gets null.
 */
export interface CensusCard { id: string; sites: number }
export interface CensusProfile { id: string; name: string; cards: CensusCard[] }
export interface CensusWorkspace { id: string; name: string; world: string; profiles: CensusProfile[] }
export type Unit = 'workspaces' | 'profiles' | 'cards' | 'websites'
export interface CensusResult { text: string; call: string }

const UNITS: Array<[Unit, RegExp]> = [['workspaces', /\bworkspaces?\b/], ['profiles', /\bprofiles?\b/], ['cards', /\bcards?\b/], ['websites', /\b(websites?|sites?|sources?)\b/]]
/** A counting question says how many / number of / count / total anywhere, or starts with list / which / show. */
const COUNTING = /\b(how many|number of|count|total|(?:types?|kinds?|categories) of|tell me what|what (?:workspaces?|profiles?|cards?)|what do you (?:have|control)|names? of|tell me (?:the )?(?:workspaces?|profiles?|cards?)|(?:workspaces?|profiles?|cards?) names?)\b|^\s*(?:please\s+)?(?:list|which|show(?: me)?|what (?:are|is) the)\b/i
const EACH = '(?:each|per|every|by|wise|one by one|which|what|list|in which|all the|all)\\s+(?:the\\s+)?'
// words that are not about what to count or where (greetings, "whole earth", "do you have") and so never make a question a different one
const STOP = new Set('the and for with are was does have has you your all any can please tell give show how many much number count total list which what each per every world worlds workspace workspaces profile profiles card cards website websites site sites source sources under inside within control controls type types kind kinds categories category hii hello hey this that these those their there whole earth planet system everything overall together currently current right now here full controlled access xomni observer name names also then thanks thank okay'.split(' '))
/** Edit distance, to forgive a typo in a filler word ("curently"). */
const near = (a: string, b: string): boolean => { if (Math.abs(a.length - b.length) > 2 || a.length < 6) return false; const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]); for (let j = 1; j <= b.length; j++) d[0]![j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length]![b.length]! <= 1 }
const filler = (w: string): boolean => STOP.has(w) || [...STOP].some((f) => near(w, f))
const words = (t: string): string[] => t.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !filler(w))
/** Words typed together ("workspaceyou", "arethe") are pulled apart first. */
const spaced = (t: string): string => t.replace(/(workspaces?|profiles?|cards?|websites?)(?=(?:you|are|the|have|what|do|in|of)\b)/gi, '$1 ').replace(/\b(are|what|is|do|me|of|tell)(?=(?:the|you|a|all|my)\b)/gi, '$1 ')
const n = (v: number): string => v.toLocaleString('en-US')

const total = (ws: CensusWorkspace[]): Record<Unit, number> => {
  const cards = ws.flatMap((w) => w.profiles.flatMap((p) => p.cards))
  return { workspaces: ws.length, profiles: ws.reduce((a, w) => a + w.profiles.length, 0), cards: cards.length, websites: cards.reduce((a, c) => a + c.sites, 0) }
}
const one = (v: number, u: Unit): string => `${n(v)} ${v === 1 ? u.replace(/s$/, '') : u}`

/** The part of the model the question names (a workspace, a profile or a world), longest name first; null when it names none. */
function named(q: string, model: CensusWorkspace[]): { label: string; model: CensusWorkspace[] } | null {
  const qw = new Set(words(q)); const found: Array<{ score: number; label: string; model: CensusWorkspace[] }> = []
  const consider = (name: string, m: CensusWorkspace[], bonus = 0): void => { const w = words(name); if (w.length > 0 && w.every((x) => qw.has(x))) found.push({ score: w.length * 10 + bonus, label: name, model: m }) }
  for (const world of new Set(model.map((w) => w.world))) consider(world, model.filter((w) => w.world === world))
  for (const w of model) consider(w.name, [w], 1)
  for (const w of model) for (const p of w.profiles) consider(p.name, [{ ...w, profiles: [p] }], 2)
  found.sort((x, y) => y.score - x.score)
  return found[0] ? { label: found[0].label, model: found[0].model } : null
}

/** What the question groups by ("each workspace", "per profile", "which worlds", "list the workspaces"), or null for one total. */
function groupOf(q: string, units: Unit[]): 'world' | 'workspace' | 'profile' | null {
  const has = (noun: string): boolean => new RegExp(`\\b${EACH}${noun}\\b`, 'i').test(q)
  if (has('worlds?') || /\b(types?|kinds?|categories) of\b/i.test(q)) return 'world'
  if (has('workspaces?')) return 'workspace'
  if (has('profiles?')) return 'profile'
  if (/\bin which\b/i.test(q) && units.length) return 'workspace'
  if (/\bnames?\b/i.test(q)) return units.includes('workspaces') ? 'workspace' : units.includes('profiles') ? 'profile' : null // "tell me workspace names"
  return null
}

/** Answers a counting question from the model, or returns null when the question is not one (then the agent answers it another way). */
export function census(question: string, model: CensusWorkspace[]): CensusResult | null {
  const q = spaced(question.trim()); if (!COUNTING.test(q)) return null
  const lower = q.toLowerCase(); const units = UNITS.filter(([, re]) => re.test(lower)).map(([u]) => u)
  if (units.length === 0 && !/\bworlds?\b/.test(lower)) return null
  const target = named(q, model); const used = new Set(words(target?.label ?? ''))
  if (words(q).some((w) => !used.has(w))) return null // it is about something else too (a topic, a name): not a plain count
  const scoped = target?.model ?? model; const where = target ? ` in ${target.label}` : ''
  const by = groupOf(q, units)
  const call = `census(${[units.join('+') || 'worlds', by ? `each ${by}` : 'total', target ? `in ${target.label}` : 'all in scope'].join(', ')})`
  if (!by) {
    const t = total(scoped); const asked: Unit[] = units.length ? units : ['workspaces', 'profiles', 'cards']
    if (asked.length === 1) return { text: `**${one(t[asked[0]!], asked[0]!)}**${where}.`, call }
    return { text: `${asked.map((u) => `- **${one(t[u], u)}**`).join('\n')}${target ? `\n\n${target.label}` : ''}`, call }
  }
  const bigList = by === 'workspace' && !target && scoped.length > 40 // too many to list one by one: the worlds first, then ask for one
  const groups: Array<{ name: string; ws: CensusWorkspace[] }> = by === 'world' || bigList ? [...new Set(scoped.map((w) => w.world))].map((w) => ({ name: w, ws: scoped.filter((x) => x.world === w) }))
    : by === 'workspace' ? scoped.map((w) => ({ name: scoped.filter((x) => x.name === w.name).length > 1 ? `${w.name} (${w.world})` : w.name, ws: [w] }))
      : scoped.flatMap((w) => w.profiles.map((p) => ({ name: scoped.length > 1 ? `${p.name} (${w.name})` : p.name, ws: [{ ...w, profiles: [p] }] })))
  const skip: Unit[] = by === 'world' || bigList ? [] : by === 'workspace' ? ['workspaces'] : ['workspaces', 'profiles']
  const asked = units.filter((u) => !skip.includes(u))
  const cols: Unit[] = by === 'world' || bigList ? [...new Set<Unit>(['workspaces', ...asked])] : asked.length ? asked : by === 'workspace' ? ['profiles', 'cards'] : ['cards']
  const rows = groups.map((g) => ({ name: g.name, t: total(g.ws) })).sort((x, y) => { for (const u of cols) if (y.t[u] !== x.t[u]) return y.t[u] - x.t[u]; return x.name.localeCompare(y.name) })
  const shown = rows.slice(0, 40); const sum = total(scoped)
  const line = (r: (typeof rows)[number]): string => `- **${r.name}** — ${cols.map((u) => one(r.t[u], u)).join(' · ')}`
  return { text: `${shown.map(line).join('\n')}${rows.length > shown.length ? `\n- …and ${rows.length - shown.length} more (ask for one by name)` : ''}${bigList ? '\n\nThat is a lot of workspaces to list; they are grouped by type. Ask for one type by name (for example "workspaces in Trending") to see them one by one.' : ''}\n\n**Total${where}** — ${cols.map((u) => one(sum[u], u)).join(' · ')}`, call }
}
