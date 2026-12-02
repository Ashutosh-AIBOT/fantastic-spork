import { MORE_WAYS, PAGES, WAY_STATUS, keyOf } from './person-pages'
import { STAGES, STAGE_STATUS, goalOf, type PersonGoal } from './person-home'

/**
 * Every answer of a person's card, as a flat list an agent can read and edit through MCP (`list_profile_fields`,
 * `set_profile_fields`): the pages (About, Home, School, College, the ways to earn, Money), the "More ways" rows,
 * the 5 stages and the life goal. The keys are exactly the ones the app reads and writes (`keyOf`), so an edit
 * made by an agent shows up on the card at once.
 */
export interface ProfileField { key: string; label: string; page: string; pageTitle: string; section: string; kind: 'text' | 'long' | 'number' | 'select'; options?: readonly string[] }

let cache: ProfileField[] | null = null
export function profileFields(): ProfileField[] {
  if (cache) return cache
  const out: ProfileField[] = []
  const add = (page: string, pageTitle: string, section: string, key: string, label: string, kind: ProfileField['kind'], options?: readonly string[]): void => { out.push({ key, label, page, pageTitle, section, kind, ...(options ? { options } : {}) }) }
  out.push({ key: GOAL_HEADLINE, label: 'Life goal (headline)', page: 'goal', pageTitle: 'Life goal', section: 'Life goal', kind: 'long' }, { key: GOAL_LINES, label: 'Life goal (more lines, one per row)', page: 'goal', pageTitle: 'Life goal', section: 'Life goal', kind: 'long' })
  for (const p of PAGES) {
    if (p.type === 'fields' || p.type === 'way') {
      for (const s of p.sections) for (const f of s.fields) add(p.id, p.title, s.title, keyOf(p.id, f.label), f.label, f.kind ?? 'text', f.options)
      if (p.slots) for (let n = 1; n <= p.slots.count; n++) for (const f of p.slots.fields) add(p.id, p.title, `${p.slots.title} ${n}`, keyOf(p.id, f.label, n), `${p.slots.title} ${n} · ${f.label}`, f.kind ?? 'text', f.options)
    }
  }
  for (const w of MORE_WAYS) { add('more', 'More ways', w, keyOf('more', `${w} status`), `${w} · status`, 'select', WAY_STATUS); add('more', 'More ways', w, keyOf('more', `${w} income`), `${w} · monthly income`, 'number'); add('more', 'More ways', w, keyOf('more', `${w} note`), `${w} · note`, 'text') }
  for (let n = 1; n <= STAGES; n++) { add('stage', 'Stages to Top 1', `Stage ${n}`, keyOf('stage', 'Target', n), `Stage ${n} · target`, 'long'); add('stage', 'Stages to Top 1', `Stage ${n}`, keyOf('stage', 'Unit', n), `Stage ${n} · unit`, 'text'); add('stage', 'Stages to Top 1', `Stage ${n}`, keyOf('stage', 'Due', n), `Stage ${n} · due`, 'text'); add('stage', 'Stages to Top 1', `Stage ${n}`, keyOf('stage', 'Status', n), `Stage ${n} · status`, 'select', STAGE_STATUS) }
  add('stage', 'Stages to Top 1', 'Stage 1', 'stage:1:target_monthly_amount', 'Stage 1 · target monthly amount ($)', 'number')
  add('stage', 'Stages to Top 1', 'Stage 1', 'stage:1:runway_months_saved', 'Stage 1 · runway months saved', 'number')
  cache = out
  return out
}

export const GOAL_HEADLINE = 'goal.headline'
export const GOAL_LINES = 'goal.lines'
export const stageKey = (n: number, part: 'Target' | 'Unit' | 'Due' | 'Status'): string => keyOf('stage', part, n)

const byKey = (): Map<string, ProfileField> => new Map(profileFields().map((f) => [f.key, f]))
export const fieldOf = (key: string): ProfileField | undefined => byKey().get(key)

/** Why a value cannot be saved under that key, or null. An empty value is always allowed (it clears the answer). */
export function checkValue(key: string, value: string): string | null {
  const f = fieldOf(key)
  if (!f) { const near = profileFields().filter((x) => x.key.includes(key.split('.').pop() ?? '') ).slice(0, 3).map((x) => x.key); return `Unknown field "${key}".${near.length ? ` Did you mean: ${near.join(', ')}?` : ''} Call list_profile_fields for the real keys.` }
  if (!value) return null
  if (f.kind === 'select' && f.options && !f.options.includes(value)) return `"${value}" is not an option of ${key}. Options: ${f.options.join(', ')}.`
  if (f.kind === 'number' && !Number.isFinite(Number(value.replace(/[, ]/g, '')))) return `${key} needs a number.`
  return null
}

/** The life goal: what the person wrote on the card, or the one written in the code for them. */
export function goalFrom(values: Readonly<Record<string, string>>, personId: string): PersonGoal {
  const h = (values[GOAL_HEADLINE] ?? '').trim()
  if (!h) return goalOf(personId)
  return { headline: h, lines: (values[GOAL_LINES] ?? '').split('\n').map((l) => l.trim()).filter(Boolean) }
}
