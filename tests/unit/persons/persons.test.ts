import { describe, expect, it } from 'vitest'
import { ASHUTOSH_HOME, ASHUTOSH_ID } from '../../../src/shared/persons/ashutosh'
import { homeOf } from '../../../src/shared/persons'
import { homeTemplate, MAX_PROFILES, TOP_ONE } from '../../../src/shared/person-home'

describe('person Home pages', () => {
  it('every page has the 13 sections, 5 stages and the one shared goal', () => {
    const h = homeTemplate('x', 'X')
    expect(h.sections.map((s) => s.id)).toEqual(['top-one', 'identity', 'story', 'now', 'money', 'plans', 'home', 'skills', 'presence', 'rules', 'risks', 'rhythm', 'provenance'])
    expect(h.stages).toHaveLength(5); expect(h.goal).toBe(TOP_ONE)
    expect(h.sections.find((s) => s.id === 'presence')!.items).toHaveLength(MAX_PROFILES)
  })
  it('Ashutosh has only what he has said: his name, the goal, his activities and that he is real; everything else is empty', () => {
    const given = ASHUTOSH_HOME.sections.flatMap((s) => [...s.fields, ...s.items.flatMap((i) => i.fields)]).filter((x) => x.value !== null).map((x) => `${x.label}=${x.value}`)
    expect(given.sort()).toEqual(['Allowed activities=Content creation, gaming, development', 'Last updated=2026-11-21', 'Name=Ashutosh', 'Real or fictional=Real person'].sort())
    expect(ASHUTOSH_HOME.goal).toBe(TOP_ONE); expect(ASHUTOSH_HOME.id).toBe(ASHUTOSH_ID)
  })
  it('a person nobody has written yet gets the empty page', () => {
    expect(homeOf('other', 'Other').sections.every((s) => s.fields.every((x) => x.value === null))).toBe(true)
    expect(homeOf(ASHUTOSH_ID, 'Ashutosh')).toBe(ASHUTOSH_HOME)
  })
})
