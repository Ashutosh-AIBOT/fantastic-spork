export type PeopleResult<T> = { ok: true; value: T } | { ok: false; error: string }

/** A person (account) on this computer. The name is whatever they typed; nothing is filled in for them. */
import type { CardLevelId } from '../../card-levels'
import type { DayExecutionResult, MyGoalsDocument, YearGoalPlan } from '../../my-goals'
export interface Person { id: string; name: string; planetId: string; createdAt: string; level?: CardLevelId; baseId?: CardLevelId; customFields?: Record<string, string>; /** The country of the account (ISO code), chosen when it was made; optional. */ country?: string; /** Set on the accounts made in Voids Plans; the accounts of Earthly Being have none. */ world?: 'void-plans' }
export interface PeopleState { people: Person[]; activeId: string | null }

/** What a person writes on their Home page. `values` are the answers to the fields (key `<page>.<field>`); `entries` is the history: targets, wishes, tries and failures, and the daily check-ins. */
export type EntryKind = 'target' | 'wish' | 'try' | 'checkin'
export interface PersonEntry { id: string; kind: EntryKind; /** When it was written (ISO). */ at: string; /** The way to earn it belongs to (a page id), when it does. */ way?: string; data: Record<string, string | number | boolean> }
export interface PersonData { values: Record<string, string>; entries: PersonEntry[] }

/** window.api.people: the accounts. Creating one is allowed only on a planet where life is possible. */
export interface PeopleApi {
  list: () => Promise<PeopleResult<PeopleState>>
  create: (name: string, planetId: string, country?: string) => Promise<PeopleResult<PeopleState>>
  setActive: (id: string) => Promise<PeopleResult<PeopleState>>
  /** The Home page data of a person (answers and history). */
  data: (personId: string) => Promise<PeopleResult<PersonData>>
  /** Save one answer; an empty text removes it. */
  setValue: (personId: string, key: string, value: string) => Promise<PeopleResult<PersonData>>
  addEntry: (personId: string, entry: { kind: EntryKind; way?: string; data: PersonEntry['data'] }) => Promise<PeopleResult<PersonData>>
  updateEntry: (personId: string, entryId: string, patch: PersonEntry['data']) => Promise<PeopleResult<PersonData>>
  removeEntry: (personId: string, entryId: string) => Promise<PeopleResult<PersonData>>
  /** A plain-text brief of the person's situation (answers, ways, targets, last check-ins) for an AI agent. */
  context: (personId: string) => Promise<PeopleResult<string>>
  getMyGoals: (personId: string) => Promise<PeopleResult<MyGoalsDocument>>
  saveMyGoalsPlan: (personId: string, plan: YearGoalPlan, changeNote: string) => Promise<PeopleResult<MyGoalsDocument>>
  logMyGoalsResult: (personId: string, date: string, patch: Partial<Omit<DayExecutionResult, 'date' | 'updatedAt' | 'updatedBy'>>) => Promise<PeopleResult<MyGoalsDocument>>
  getSystemMode?: (personId: string) => Promise<PeopleResult<import('../../system-mode').SystemModeState>>
  runSystemDeltaNow?: (personId: string) => Promise<PeopleResult<import('../../system-mode').SystemModeState>>
  runSystemQueueNow?: (personId: string) => Promise<PeopleResult<import('../../system-mode').SystemModeState>>
  toggleSystemTask?: (personId: string, taskId: string, enabled: boolean) => Promise<PeopleResult<import('../../system-mode').SystemModeState>>
}
