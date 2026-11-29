import type { PersonData, PersonEntry } from './contracts/ipc'
import { MORE_WAYS, PAGES, keyOf } from './person-pages'
import { STAGES } from './person-home'
import { goalFrom } from './profile-schema'

/** The plain-text brief of a person's situation for an AI agent: their answers, the ways they earn, targets, wishes, tries and the last check-ins. Only what is written; empty answers are left out. */
export function buildContext(name: string, defaults: Record<string, string>, data: PersonData, lastCheckins = 14, personId = ''): string {
  const v = { ...defaults, ...data.values }
  const out: string[] = [`Person: ${name}`, `Goal: ${[goalFrom(v, personId).headline, ...goalFrom(v, personId).lines].join(' ')}`]
  for (const p of PAGES.filter((x) => x.type === 'fields' || x.type === 'way')) {
    const lines: string[] = []
    const add = (label: string, key: string): void => { if (v[key]) lines.push(`- ${label}: ${v[key]}`) }
    for (const s of p.sections) for (const f of s.fields) add(f.label, keyOf(p.id, f.label))
    if (p.slots) for (let n = 1; n <= p.slots.count; n++) for (const f of p.slots.fields) add(`${p.slots.title} ${n} ${f.label}`, keyOf(p.id, f.label, n))
    if (lines.length > 0) out.push('', `## ${p.title}`, ...lines)
  }
  const more = MORE_WAYS.map((w) => ({ w, s: v[keyOf('more', `${w} status`)], i: v[keyOf('more', `${w} income`)], n: v[keyOf('more', `${w} note`)] })).filter((x) => x.s || x.i || x.n)
  if (more.length > 0) out.push('', '## More ways', ...more.map((x) => `- ${x.w}: ${[x.s, x.i && `income ${x.i}`, x.n].filter(Boolean).join(', ')}`))
  const stages = Array.from({ length: STAGES }, (_, i) => ({ i: i + 1, t: v[keyOf('stage', 'Target', i + 1)], u: v[keyOf('stage', 'Unit', i + 1)], d: v[keyOf('stage', 'Due', i + 1)], s: v[keyOf('stage', 'Status', i + 1)] })).filter((x) => x.t)
  if (stages.length > 0) out.push('', '## Stages to Top 1', ...stages.map((x) => `- Stage ${x.i}: ${x.t}${x.u ? ` ${x.u}` : ''}${x.d ? ` by ${x.d}` : ''} (${x.s || 'Not started'})`))
  const line = (e: PersonEntry): string => `- ${e.at.slice(0, 10)}${e.way ? ` [${e.way}]` : ''}: ${Object.entries(e.data).map(([k, x]) => `${k}=${x}`).join('; ')}`
  const of = (k: PersonEntry['kind']): PersonEntry[] => data.entries.filter((e) => e.kind === k)
  for (const [k, title] of [['target', 'Targets'], ['wish', 'Wishes'], ['try', 'Tries and failures']] as const) if (of(k).length > 0) out.push('', `## ${title}`, ...of(k).map(line))
  const checks = of('checkin').slice(-lastCheckins)
  if (checks.length > 0) out.push('', `## Daily check-ins (last ${checks.length})`, ...checks.map(line))
  return out.join('\n')
}
