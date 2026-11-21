import type { PersonEntry } from '../shared/contracts/ipc'
import { MORE_WAYS, keyOf } from '../shared/person-pages'

/** One person's Home, written in short form: for each page the answers by field name (the names on the Home page), the content profiles, the other ways, the five stages, and the history (targets, wishes, tries, check-ins). Everything is invented and every number is an estimate. */
export interface HomeSpec {
  pages: Record<string, Record<string, string>>
  slots: Array<Record<string, string>>
  more: Array<[name: string, status: string, income?: string, note?: string]>
  stages: Array<[target: string, unit: string, due: string, status?: string]>
  targets: Array<{ text: string; number?: number; unit?: string; due?: string }>
  wishes: string[]
  tries: Array<{ what: string; result: string; money?: number; lesson: string; way: string }>
  days: Array<{ feeling: string; energy: string; hours: number; money: number; did: string; wrong?: string; tomorrow: string }>
}

export function makeHome(prefix: string, s: HomeSpec): { defaults: Record<string, string>; entries: PersonEntry[] } {
  const defaults: Record<string, string> = {}
  for (const [page, answers] of Object.entries(s.pages)) for (const [label, v] of Object.entries(answers)) defaults[keyOf(page, label)] = v
  s.slots.forEach((slot, i) => { for (const [label, v] of Object.entries(slot)) defaults[keyOf('content', label, i + 1)] = v })
  for (const [name, status, income, note] of s.more) {
    const w = MORE_WAYS.find((x) => x.startsWith(name)); if (!w) throw new Error(`Unknown way: ${name}`)
    defaults[keyOf('more', `${w} status`)] = status; if (income) defaults[keyOf('more', `${w} income`)] = income; if (note) defaults[keyOf('more', `${w} note`)] = note
  }
  s.stages.forEach(([target, unit, due, status], i) => { const n = i + 1; defaults[keyOf('stage', 'Target', n)] = target; defaults[keyOf('stage', 'Unit', n)] = unit; defaults[keyOf('stage', 'Due', n)] = due; defaults[keyOf('stage', 'Status', n)] = status ?? 'Not started' })
  const day = (d: number, data: PersonEntry['data'], kind: PersonEntry['kind'], way?: string): PersonEntry => ({ id: `${prefix}-${kind}-${d}`, kind, at: `2026-11-${String(d).padStart(2, '0')}T21:00:00.000Z`, ...(way ? { way } : {}), data })
  let n = 0
  const entries: PersonEntry[] = [
    ...s.targets.map((t) => day(++n, { text: t.text, ...(t.number !== undefined ? { number: t.number } : {}), ...(t.unit ? { unit: t.unit } : {}), ...(t.due ? { due: t.due } : {}), done: false }, 'target')),
    ...s.wishes.map((text) => day(++n, { text, done: false }, 'wish')),
    ...s.tries.map((t) => day(++n, { what: t.what, result: t.result, ...(t.money !== undefined ? { money: t.money } : {}), lesson: t.lesson }, 'try', t.way)),
    ...s.days.map((d, i) => day(14 + i, Object.fromEntries(Object.entries({ feeling: d.feeling, energy: d.energy, hours: d.hours, money: d.money, did: d.did, wrong: d.wrong ?? '', tomorrow: d.tomorrow }).filter(([, v]) => v !== '')), 'checkin'))
  ]
  return { defaults, entries }
}
