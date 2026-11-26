import { describe, expect, it } from 'vitest'
import type { PersonData } from '../../../src/shared/contracts/ipc'
import { buildContext } from '../../../src/shared/person-context'
import { MAX_PROFILES, STAGES, TOP_ONE } from '../../../src/shared/person-home'
import { MORE_WAYS, PAGES, WAYS, keyOf, pageOf } from '../../../src/shared/person-pages'
import { VOIDS_PEOPLE } from '../../../src/voidsplan'
import { ASHUTOSH_ID, SEED_PEOPLE, defaultsOf, seedEntriesOf, THIAGO_ID } from '../../../src/shared/persons'

describe('person pages', () => {
  it('the sidebar has the Dashboard first, then life, every way to earn, money and the journey', () => {
    expect(PAGES.map((p) => p.id)).toEqual(['dashboard', 'about', 'home', 'school', 'college', 'company', 'content', 'social', 'trader', 'freelancer', 'business', 'more', 'money', 'targets', 'tries', 'checkin'])
    expect(WAYS.map((w) => w.id)).toEqual(['company', 'content', 'social', 'trader', 'freelancer', 'business'])
    expect(pageOf('content')!.slots).toMatchObject({ count: MAX_PROFILES })
    expect(MORE_WAYS.length).toBeGreaterThanOrEqual(10); expect(STAGES).toBe(5)
  })
  it('every answer has its own key', () => {
    const keys = PAGES.flatMap((p) => [...p.sections.flatMap((s) => s.fields.map((f) => keyOf(p.id, f.label))), ...(p.slots ? Array.from({ length: p.slots.count }, (_, i) => p.slots!.fields.map((f) => keyOf(p.id, f.label, i + 1))).flat() : [])])
    expect(new Set(keys).size).toBe(keys.length); expect(keys.every((k) => /^[A-Za-z0-9._-]{1,90}$/.test(k))).toBe(true)
    expect(keyOf('content', 'Handle', 3)).toBe('content.3.handle')
  })
  it('Ashutosh starts with only what he has said', () => {
    expect(defaultsOf(ASHUTOSH_ID)).toEqual({ 'about.name': 'Ashutosh', 'about.real-or-fictional': 'Real person', 'about.allowed-activities': 'Content creation, gaming, development' })
    expect(defaultsOf('someone-else')).toEqual({})
  })
})

describe('the brief for an AI agent', () => {
  const data: PersonData = { values: { 'content.1.handle': '@ash', 'stage.1.target': '1000', 'more.gaming-streams-tournaments-status': 'Thinking' }, entries: [
    { id: 'a', kind: 'target' as const, at: '2026-11-21T08:00:00Z', data: { text: 'First 1000 subscribers', done: false } },
    { id: 'b', kind: 'try' as const, at: '2026-11-21T09:00:00Z', way: 'content', data: { what: 'Daily shorts', result: 'Failed', lesson: 'No hook' } },
    { id: 'c', kind: 'checkin' as const, at: '2026-11-21T20:00:00Z', data: { feeling: '3 · Okay', hours: 4, tomorrow: 'Film two videos' } }
  ] }
  it('has the goal, what is written, targets, tries and the check-ins; empty things are left out', () => {
    const t = buildContext('Ashutosh', defaultsOf(ASHUTOSH_ID), data)
    expect(t).toContain(`Goal: ${TOP_ONE}`); expect(t).toContain('- Name: Ashutosh'); expect(t).toContain('Profile 1 Handle: @ash'); expect(t).toContain('Stage 1: 1000')
    expect(t).toContain('First 1000 subscribers'); expect(t).toContain('Daily shorts'); expect(t).toContain('tomorrow=Film two videos')
    expect(t).not.toContain('Year of birth'); expect(t).not.toContain('## School')
  })
  it('keeps only the last check-ins', () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, kind: 'checkin' as const, at: `2026-11-${String(i + 1).padStart(2, '0')}T08:00:00Z`, data: { hours: i } }))
    expect(buildContext('X', {}, { values: {}, entries: many }, 5)).toContain('last 5')
  })
})

describe('Thiago, the made-up person', () => {
  const known = new Set([...PAGES.flatMap((p) => [...p.sections.flatMap((s) => s.fields.map((f) => keyOf(p.id, f.label))), ...(p.slots ? Array.from({ length: p.slots.count }, (_, i) => p.slots!.fields.map((f) => keyOf(p.id, f.label, i + 1))).flat() : [])]), ...MORE_WAYS.flatMap((w) => ['status', 'income', 'note'].map((x) => keyOf('more', `${w} ${x}`))), ...[1, 2, 3, 4, 5].flatMap((n) => ['Target', 'Unit', 'Due', 'Status'].map((x) => keyOf('stage', x, n)))])
  it('is a 23-year-old man in Brazil, marked fictional, with the same goal stages as everyone', () => {
    const d = defaultsOf(THIAGO_ID)
    expect(2026 - Number(d['about.year-of-birth'])).toBe(23); expect(d['about.gender']).toBe('Man'); expect(d['about.country']).toBe('Brazil'); expect(d['about.real-or-fictional']).toMatch(/Fictional/)
    expect([1, 2, 3, 4, 5].every((n) => d[`stage.${n}.target`])).toBe(true)
  })
  it('every answer written for him belongs to a real field (no typos), and he has at most 7 profiles', () => {
    const keys = Object.keys(defaultsOf(THIAGO_ID)); expect(keys.filter((x) => !known.has(x))).toEqual([])
    expect(keys.filter((x) => /^content\.\d\.platform$/.test(x)).length).toBeLessThanOrEqual(MAX_PROFILES)
  })
  it('starts with targets, wishes, tries and a week of check-ins; they are written by hand and have unique ids', () => {
    const e = seedEntriesOf(THIAGO_ID); const by = (k: string): number => e.filter((x) => x.kind === k).length
    expect([by('target'), by('wish'), by('try'), by('checkin')]).toEqual([3, 3, 5, 7]); expect(new Set(e.map((x) => x.id)).size).toBe(e.length)
  })
  it('the seeded people are the 8 of Voids Plans, System-Controlled & Ashutosh first, each with their own id', () => { expect(SEED_PEOPLE.map((p) => p.name)).toEqual(['System-Controlled', 'Ashutosh', 'Thiago Barbosa Lima', 'Amara Okafor', 'Mateo Fernández', 'Liam O’Connor', 'Wei Chen', 'Kwame Mensah']); expect(new Set(SEED_PEOPLE.map((p) => p.id)).size).toBe(8) })
  it('every answer of every person is a real field of the Home page, in the same format; only Ashutosh is nearly empty', () => {
    const real = new Set(PAGES.flatMap((p) => [...p.sections.flatMap((s) => s.fields.map((f) => keyOf(p.id, f.label))), ...(p.slots ? Array.from({ length: p.slots.count }, (_, i) => p.slots!.fields.map((f) => keyOf(p.id, f.label, i + 1))).flat() : [])]))
    const extra = (k: string): boolean => /^stage\.[1-5]\.(target|unit|due|status)$/.test(k) || /^more\.[a-z0-9-]+-(status|income|note)$/.test(k)
    for (const person of VOIDS_PEOPLE) {
      const bad = Object.keys(person.defaults).filter((k) => !real.has(k) && !extra(k)); expect(bad, person.slug).toEqual([])
      if (person.slug === 'ashutosh') { expect(Object.keys(person.defaults)).toHaveLength(3); continue }
      expect(Object.keys(person.defaults).length, person.slug).toBeGreaterThan(100)
      expect(person.defaults[keyOf('about', 'Real or fictional')]).toContain('Fictional'); expect(person.entries.filter((e) => e.kind === 'checkin')).toHaveLength(7); expect(person.entries.filter((e) => e.kind === 'target').length).toBeGreaterThanOrEqual(3)
      expect(person.defaults[keyOf('stage', 'Target', 5)], person.slug).toBeTruthy()
    }
    expect(new Set(VOIDS_PEOPLE.map((p) => p.defaults[keyOf('about', 'Name')])).size).toBe(7)
    expect(VOIDS_PEOPLE.map((p) => p.country).filter((c) => c === 'CN' || c === 'US')).toEqual(['US', 'CN']) // one person from America, one from China
    expect(VOIDS_PEOPLE.find((p) => p.slug === 'wei')!.defaults[keyOf('about', 'Country')]).toBe('China'); expect(VOIDS_PEOPLE.find((p) => p.slug === 'liam')!.defaults[keyOf('about', 'Country')]).toBe('United States')
  })
})

import { goalOf } from '../../../src/shared/person-home'
import { ASHUTOSH_ID as ASH, THIAGO_ID as THI } from '../../../src/shared/persons'
describe('goals', () => {
  it('Ashutosh has his own goal and everyone else keeps Top 1', () => {
    expect(goalOf(ASH).headline).toBe('Protect my family and all my loved ones from everything, even from death, until my own death.'); expect(goalOf(ASH).lines).toHaveLength(1)
    expect(goalOf(THI)).toEqual({ headline: TOP_ONE, lines: [] })
  })
})
