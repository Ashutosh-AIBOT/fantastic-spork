/** The Home page of a person in Voids Plans. The page list lives in `person-pages.ts`; what a person has written is in `PersonData` (main). Nothing is ever invented: an unanswered field says "Not provided yet". */
export const TOP_ONE = 'Become the Top 1 human on Earth.'
export const MAX_PROFILES = 7
export const STAGES = 5
export const STAGE_STATUS = ['Not started', 'On track', 'Behind', 'Done'] as const

/** A goal written by the person: one headline and the lines under it, in order. */
export interface PersonGoal { headline: string; lines: readonly string[] }
export const TOP_ONE_GOAL: PersonGoal = { headline: TOP_ONE, lines: [] }
/** The goals written by hand, by person id ('vp-person-ashutosh' is `ASHUTOSH_ID`). A person with none here has the Top 1 goal. */
const GOALS: Record<string, PersonGoal> = {
  'vp-person-ashutosh': {
    headline: 'Protect my family and all my loved ones from everything, even from death, until my own death.',
    lines: ['Give me a way to protect them, or give me death, or I will destroy every way of living in this system.']
  }
}
export const goalOf = (personId: string): PersonGoal => GOALS[personId] ?? TOP_ONE_GOAL
