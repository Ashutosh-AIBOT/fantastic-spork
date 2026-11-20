/** The Home page of one person in Voids Plans: 13 sections, the same for everyone. A value nobody has given is `null` and the page says "Not provided yet"; nothing is ever invented. */
export type Fact = string | number | null
export interface Field { label: string; value: Fact }
export interface Item { title: string; fields: Field[] }
export interface Section { id: string; title: string; intro: string; fields: Field[]; items: Item[]; /** Said when there are no items yet. */ empty?: string }
export type StageStatus = 'not-started' | 'on-track' | 'behind' | 'done'
export interface Stage { label: string; target: Fact; unit: Fact; due: Fact; status: StageStatus }
export interface PersonHome { id: string; name: string; /** The goal, the same for all 25. */ goal: string; stages: Stage[]; sections: Section[] }

export const TOP_ONE = 'Become the Top 1 human on Earth.'
export const MAX_PROFILES = 7

const f = (...labels: string[]): Field[] => labels.map((label) => ({ label, value: null }))
const profileSlot = (n: number): Item => ({ title: `Profile ${n} of ${MAX_PROFILES}`, fields: f('Platform', 'Handle', 'Niche', 'Audience size', 'Posting rhythm', 'Monetisation', 'Verified') })

/** The empty Home page: every field null. A person file fills in what is really known (see `persons/`). */
export function homeTemplate(id: string, name: string): PersonHome {
  const sec = (sid: string, title: string, intro: string, fields: Field[], extra: Partial<Section> = {}): Section => ({ id: sid, title, intro, fields, items: [], ...extra })
  return {
    id, name, goal: TOP_ONE,
    stages: [1, 2, 3, 4, 5].map((n) => ({ label: `Stage ${n}`, target: null, unit: null, due: null, status: 'not-started' as const })),
    sections: [
      sec('top-one', 'Top-1 target', 'The goal, where they stand today and the gap to close.', f('Where they are now', 'The gap to Top 1', 'Allowed activities')),
      sec('identity', 'Identity', 'Who they are.', f('Name', 'Year of birth', 'Gender', 'Languages', 'City', 'Country', 'Time zone', 'Home currency')),
      sec('story', 'Story', '5 to 8 dated turning points: education, jobs, first money, failures, and why they do what they do.', [], { empty: 'No turning points provided yet.' }),
      sec('now', 'Now', 'What is true this month.', f('Current role', 'One-line status', 'This month’s focus', 'Free hours per day')),
      sec('money', 'Money map', 'Every income stream with its method, monthly amount, hours of effort and stability; then what goes out.', f('Monthly expenses', 'Savings', 'Runway (months)', 'Debts'), { empty: 'No income streams provided yet.' }),
      sec('plans', 'Plans', 'The near stages of the path, each with a number and a status.', f('90 days', '1 year', '5 years')),
      sec('home', 'Home condition', 'The place they live and work from.', f('Housing', 'Rent or own', 'Internet quality', 'Power cuts', 'Workspace', 'Equipment', 'Family situation', 'Health and energy')),
      sec('skills', 'Skills and gaps', 'What they are good at and what holds them back.', f('Strengths', 'Weak points', 'Tools they use')),
      sec('presence', 'Presence', `Their profiles, at most ${MAX_PROFILES}.`, [], { items: Array.from({ length: MAX_PROFILES }, (_, i) => profileSlot(i + 1)) }),
      sec('rules', 'Money rules of their country', 'How money reaches them.', f('How they get paid', 'Tax or legal form', 'Platform payout limits')),
      sec('risks', 'Risks', 'What can stop them.', f('Dependence on one platform', 'Seasonality', 'Legal limits', 'Health limits')),
      sec('rhythm', 'Weekly rhythm', 'A typical week and what comes next.', f('Typical week', 'Next action 1', 'Next action 2', 'Next action 3')),
      sec('provenance', 'Provenance', 'Where this page comes from.', f('Real or fictional', 'Last updated', 'Numbers that are estimates'))
    ]
  }
}

/** Fills known values into a template by section id and field label; anything not named stays null. */
export function fill(home: PersonHome, known: Record<string, Record<string, Fact>>): PersonHome {
  return { ...home, sections: home.sections.map((s) => ({ ...s, fields: s.fields.map((x) => { const v = known[s.id]?.[x.label]; return v === undefined ? x : { ...x, value: v } }) })) }
}
