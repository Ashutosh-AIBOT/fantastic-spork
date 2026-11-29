import { rowOn, ruleOf, setRule, summarize, toggle, siteOn, type Overrides, type Rule, type Schedules } from '../../shared/scraping'
import type { ScrapingView } from '../../shared/contracts/collections'
import { scopeIndex } from '../collections/scraping-handlers'

const FILE = 'scope.json'
export const KEY = /^(g:\d{2}|d:\d{3,5}|[sr]:[a-z0-9-]+)$/
export const RULE_KEY = /^(g:\d{2}|d:\d{3,5}|s:[a-z0-9-]+|\*)$/

/** The global on/off of websites: which ones the app fetches at all. Same rules as a card's (shared/scraping), kept in one small file. */
export async function createGlobalScope(io: { read(k: string): Promise<string | null>; write(k: string, t: string): Promise<void> }) {
  let overrides: Overrides = {}
  let paused = false
  let schedules: Schedules = {}
  let weeklyDayNum = 0
  try {
    const f = JSON.parse((await io.read(FILE)) ?? '{}') as { overrides?: Overrides; paused?: boolean; schedules?: Schedules; weeklyDay?: number }
    overrides = f.overrides ?? {}; paused = f.paused === true; schedules = f.schedules ?? {}
    if (typeof f.weeklyDay === 'number' && Number.isInteger(f.weeklyDay) && f.weeklyDay >= 0 && f.weeklyDay <= 6) weeklyDayNum = f.weeklyDay
  } catch { overrides = {} }
  const save = (): Promise<void> => io.write(FILE, JSON.stringify({ overrides, paused, schedules, weeklyDay: weeklyDayNum }))
  const view = (): ScrapingView => ({ projectId: 'global', overrides, paused, schedules, ...summarize(overrides, scopeIndex()) })
  return {
    /** Is this website read? Never while everything is paused. */
    on: (siteId: string): boolean => !paused && siteOn(overrides, scopeIndex(), siteId),
    /** Is it switched on, paused or not (for what to keep on disk)? */
    rowOn: (rowId: string): boolean => !paused && rowOn(overrides, scopeIndex(), rowId),
    chosen: (siteId: string): boolean => siteOn(overrides, scopeIndex(), siteId),
    /** How often a website is read, and where the rule comes from. */
    ruleOf: (siteId: string): { rule: Rule; from: 'default' | 'group' | 'domain' | 'site' } => ruleOf(schedules, scopeIndex(), siteId),
    async setRule(key: unknown, rule: Partial<Rule> | null): Promise<ScrapingView> {
      if (typeof key !== 'string' || !RULE_KEY.test(key)) throw new Error('That is not a website, domain or group.')
      schedules = setRule(schedules, scopeIndex(), key, rule); await save(); return view()
    },
    anyOn: (): boolean => Object.values(overrides).includes('on'),
    /** Switch many websites on or off in one go (one save): used for the websites of a system card. */
    async toggleMany(ids: unknown, on: unknown): Promise<ScrapingView> {
      if (!Array.isArray(ids) || ids.length > 2000 || ids.some((i) => typeof i !== 'string' || !/^[a-z0-9-]+$/.test(i))) throw new Error('That is not a list of websites.')
      for (const id of ids as string[]) overrides = toggle(overrides, scopeIndex(), `s:${id}`, on === true)
      await save(); return view()
    },
    /** Switch these websites on or off and give them one rule (`null` takes the rule away, `undefined` leaves it), all in one save: what a card's reading schedule does. */
    async apply(ids: unknown, on: unknown, rule: Partial<Rule> | null | undefined): Promise<ScrapingView> {
      if (!Array.isArray(ids) || ids.length > 2000 || ids.some((i) => typeof i !== 'string' || !/^[a-z0-9-]+$/.test(i))) throw new Error('That is not a list of websites.')
      for (const id of ids as string[]) { overrides = toggle(overrides, scopeIndex(), `s:${id}`, on === true); if (rule !== undefined) schedules = setRule(schedules, scopeIndex(), `s:${id}`, rule) }
      await save(); return view()
    },
    /** What these websites are set to: how many are on, and the one rule they share (or none / mixed). */
    schedule: (ids: readonly string[]): { on: number; total: number; times: number | 'auto' | 'mixed' } => {
      const rules = ids.map((i) => ruleOf(schedules, scopeIndex(), i)); const own = rules.filter((r) => r.from === 'site').map((r) => r.rule.timesPerDay)
      return { on: ids.filter((i) => siteOn(overrides, scopeIndex(), i)).length, total: ids.length, times: own.length === 0 ? 'auto' : own.length === ids.length && new Set(own).size === 1 ? own[0]! : 'mixed' }
    },
    /** How many of these websites are switched on for reading (pause not counted). */
    status: (ids: readonly string[]): { on: number; total: number } => ({ on: ids.filter((i) => siteOn(overrides, scopeIndex(), i)).length, total: ids.length }),
    async pause(value: unknown): Promise<ScrapingView> { paused = value === true; await save(); return view() },
    weeklyDay: (): number => weeklyDayNum,
    async setWeeklyDay(day: unknown): Promise<void> {
      if (typeof day !== 'number' || !Number.isInteger(day) || day < 0 || day > 6) throw new Error('Weekday must be an integer between 0 and 6.')
      weeklyDayNum = day; await save()
    },
    view,
    async toggle(key: unknown, on: unknown): Promise<ScrapingView> {
      if (typeof key !== 'string' || !KEY.test(key)) throw new Error('That is not a website, domain or group.')
      overrides = toggle(overrides, scopeIndex(), key, on === true)
      await save()
      return view()
    }
  }
}
export type GlobalScope = Awaited<ReturnType<typeof createGlobalScope>>
