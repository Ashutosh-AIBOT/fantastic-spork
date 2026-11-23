import { keyOf } from '../../shared/person-pages'

/** Ashutosh, the first person of Voids Plans, written by hand. Only what he has said is here; every other answer stays empty until he writes it on his Home page. His goal is his own (`goalOf` in shared/person-home.ts): his own words, corrected for grammar only. */
export const ASHUTOSH_ID = 'vp-person-ashutosh'
export const ASHUTOSH_DEFAULTS: Record<string, string> = {
  [keyOf('about', 'Name')]: 'Ashutosh',
  [keyOf('about', 'Real or fictional')]: 'Real person',
  [keyOf('about', 'Allowed activities')]: 'Content creation, gaming, development'
}
