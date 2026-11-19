import type { ScopeIndex } from './scope'
import { domainKey, groupKey, siteKey } from './scope'

/** How often a website is read: times a day, spread over a window of the day (hours, local time). */
export interface Rule { timesPerDay: number; windowStartHour: number; windowEndHour: number }
/** Rules where a person set one: `g:03` group, `d:031` domain, `s:<site id>` website. */
export type Schedules = Record<string, Rule>
export type RuleFrom = 'default' | 'group' | 'domain' | 'site'

export const DEFAULT_RULE: Rule = { timesPerDay: 3, windowStartHour: 6, windowEndHour: 22 }
export const MAX_TIMES = 24

/** A safe rule: whole numbers, 1 to 24 times a day, a window of at least one hour inside 0-24. */
export function clampRule(r: Partial<Rule>): Rule {
  const int = (v: unknown, d: number): number => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : d)
  const start = Math.min(23, Math.max(0, int(r.windowStartHour, DEFAULT_RULE.windowStartHour)))
  const end = Math.min(24, Math.max(start + 1, int(r.windowEndHour, DEFAULT_RULE.windowEndHour)))
  return { timesPerDay: Math.min(MAX_TIMES, Math.max(1, int(r.timesPerDay, DEFAULT_RULE.timesPerDay))), windowStartHour: start, windowEndHour: end }
}

/** The key of the rule every website without a more specific one follows ('*'); the built-in default when nobody set it. */
export const ALL_KEY = '*'
const base = (s: Schedules): Rule => s[ALL_KEY] ?? DEFAULT_RULE

/** The rule of a website: its own, then its domain's, then its group's, then the one for everything ('*'), then the built-in default. */
export function ruleOf(s: Schedules, index: ScopeIndex, siteId: string): { rule: Rule; from: RuleFrom } {
  if (s[siteKey(siteId)]) return { rule: s[siteKey(siteId)], from: 'site' }
  const d = index.domainOfSite.get(siteId)
  return d === undefined ? { rule: base(s), from: 'default' } : ruleOfDomain(s, index, d)
}

/** The rule a domain gives its websites (its own, its group's or the default). */
export function ruleOfDomain(s: Schedules, index: ScopeIndex, domain: number): { rule: Rule; from: RuleFrom } {
  if (s[domainKey(domain)]) return { rule: s[domainKey(domain)], from: 'domain' }
  const g = index.groupOfDomain.get(domain)
  return g !== undefined && s[groupKey(g)] ? { rule: s[groupKey(g)], from: 'group' } : { rule: base(s), from: 'default' }
}

/**
 * Set (or with null, remove) the rule of a group, a domain or a website. Like the switches, it clears the rules below it, so everything inside follows it.
 * Returns a new record; a removed rule (null) simply follows what is above.
 */
export function setRule(s: Schedules, index: ScopeIndex, key: string, rule: Partial<Rule> | null): Schedules {
  if (key === ALL_KEY) return rule ? { [ALL_KEY]: clampRule(rule) } : {}
  const next: Schedules = { ...s }
  const inGroup = (d: number): boolean => key.startsWith('g:') && index.groupOfDomain.get(d) === Number(key.slice(2))
  for (const k of Object.keys(next)) {
    if (k.startsWith('d:') && inGroup(Number(k.slice(2)))) delete next[k]
    else if (k.startsWith('s:')) {
      const d = index.domainOfSite.get(k.slice(2))
      if (d === undefined || (key.startsWith('d:') && d === Number(key.slice(2))) || inGroup(d)) delete next[k]
    }
  }
  delete next[key]
  if (rule) next[key] = clampRule(rule)
  return next
}

export const describeRule = (r: Rule): string => `${r.timesPerDay}× a day, ${String(r.windowStartHour).padStart(2, '0')}:00–${String(r.windowEndHour).padStart(2, '0')}:00`
