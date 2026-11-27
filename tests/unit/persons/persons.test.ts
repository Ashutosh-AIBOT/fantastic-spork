import { describe, expect, it } from 'vitest'
import type { PersonData } from '../../../src/shared/contracts/ipc'
import { buildContext } from '../../../src/shared/person-context'
import { MAX_PROFILES, STAGES, TOP_ONE } from '../../../src/shared/person-home'
import { MORE_WAYS, PAGES, WAYS, keyOf, pageOf } from '../../../src/shared/person-pages'
import { VOIDS_PEOPLE } from '../../../src/voidsplan'
import { ASHUTOSH_ID, SEED_PEOPLE, defaultsOf, seedEntriesOf } from '../../../src/shared/persons'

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

describe('Voids Plans after the fresh start (2026-11-28)', () => {
  it('the seeded people are System-Controlled and Ashutosh only, each with their own id', () => {
    expect(SEED_PEOPLE.map((p) => p.name)).toEqual(['System-Controlled', 'Ashutosh'])
    expect(VOIDS_PEOPLE.map((p) => p.slug)).toEqual(['ashutosh'])
  })
  it('Ashutosh starts with no written entries; his answers are real Home page fields', () => {
    expect(seedEntriesOf(ASHUTOSH_ID)).toEqual([])
    const real = new Set(PAGES.flatMap((p) => p.sections.flatMap((s) => s.fields.map((f) => keyOf(p.id, f.label)))))
    expect(Object.keys(defaultsOf(ASHUTOSH_ID)).filter((k) => !real.has(k))).toEqual([])
  })
})

import { goalOf } from '../../../src/shared/person-home'
import { ASHUTOSH_ID as ASH } from '../../../src/shared/persons'
describe('goals', () => {
  it('Ashutosh has his own goal and everyone else keeps Top 1', () => {
    expect(goalOf(ASH).headline).toBe('Protect my family and all my loved ones from everything, even from death, until my own death.'); expect(goalOf(ASH).lines).toHaveLength(1)
    expect(goalOf('vp-person-someone')).toEqual({ headline: TOP_ONE, lines: [] })
  })
})
