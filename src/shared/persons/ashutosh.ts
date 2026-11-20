import { fill, homeTemplate, TOP_ONE, type PersonHome } from '../person-home'

/** Ashutosh, the first person of Voids Plans, written by hand. Only what he has said is here; every other field stays empty until he tells it. The goal is the same as everyone's. */
export const ASHUTOSH_ID = 'vp-person-ashutosh'
export const ASHUTOSH_HOME: PersonHome = fill(homeTemplate(ASHUTOSH_ID, 'Ashutosh'), {
  'top-one': { 'Allowed activities': 'Content creation, gaming, development' },
  identity: { Name: 'Ashutosh' },
  provenance: { 'Real or fictional': 'Real person', 'Last updated': '2026-11-21' }
})
export const ASHUTOSH_GOAL = TOP_ONE
