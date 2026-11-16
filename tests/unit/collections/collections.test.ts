import { describe, expect, it } from 'vitest'
import {
  FULL_CONTROL_REQUIRED, cardAllowsSuite, validateCardDescriptor, validateRegistry,
  validateSuiteDescriptor, type CardDescriptor, type SuiteDescriptor
} from '../../../src/shared/collections'

const suite = (over: Partial<SuiteDescriptor> = {}): SuiteDescriptor => ({
  id: 'slack-full-control', group: 'full-control', name: 'Slack', version: '1.0.0', icon: '💬',
  urlPatterns: [{ host: '*.slack.com' }], provides: [...FULL_CONTROL_REQUIRED], permissions: ['send-messages'],
  needsLogin: true, ...over
})
const card = (over: Partial<CardDescriptor> = {}): CardDescriptor => ({
  id: 'freelancer', name: 'Freelancer', icon: '💼', version: '1.0.0', presets: [{ id: 'none', label: 'Empty', tabs: [] }], defaultPreset: 'none',
  powers: { allowed: ['full-control/*'] }, agent: { name: 'Xomni' }, ...over
})

describe('suite descriptor', () => {
  it('accepts a complete full-control suite', () => expect(validateSuiteDescriptor(suite())).toEqual([]))
  it('names the missing mandatory part', () => {
    const errs = validateSuiteDescriptor(suite({ provides: ['session'] }))
    expect(errs.join(' ')).toContain('must provide "health"')
  })
  it('does not require every part for a scraper', () => {
    expect(validateSuiteDescriptor(suite({ group: 'website-scrapers', provides: ['logs'] }))).toEqual([])
  })
  it('lets an automation flow have no site address', () => {
    expect(validateSuiteDescriptor(suite({ group: 'automation-flows', urlPatterns: [], provides: [] }))).toEqual([])
  })
  it('still requires an address for a scraper', () => {
    expect(validateSuiteDescriptor(suite({ group: 'website-scrapers', urlPatterns: [] })).length).toBeGreaterThan(0)
  })
  it('rejects unknown group, bad version, unknown provides', () => {
    const errs = validateSuiteDescriptor(suite({ group: 'x' as never, version: '1', provides: ['zzz' as never] }))
    expect(errs.length).toBeGreaterThanOrEqual(3)
  })
  it('rejects a too-broad wildcard host', () => {
    expect(validateSuiteDescriptor(suite({ urlPatterns: [{ host: '*.com' }] })).length).toBeGreaterThan(0)
  })
})

describe('card descriptor', () => {
  it('accepts a valid card', () => expect(validateCardDescriptor(card())).toEqual([]))
  it('rejects a bad power pattern and missing agent', () => {
    const errs = validateCardDescriptor(card({ powers: { allowed: ['slack'] }, agent: { name: '' } }))
    expect(errs).toHaveLength(2)
  })
  it('allows by exact name or by group wildcard only', () => {
    expect(cardAllowsSuite(card(), 'full-control/slack')).toBe(true)
    expect(cardAllowsSuite(card(), 'website-scrapers/x')).toBe(false)
    expect(cardAllowsSuite(card({ powers: { allowed: ['full-control/slack'] } }), 'full-control/teams')).toBe(false)
  })
})

describe('card presets', () => {
  it('needs at least one preset and a default that exists', () => {
    expect(validateCardDescriptor(card({ presets: [] })).join(' ')).toContain('at least one preset')
    expect(validateCardDescriptor(card({ defaultPreset: 'nope' })).join(' ')).toContain('defaultPreset')
  })
  it('rejects duplicate presets, duplicate tabs, bad link and app tabs', () => {
    const t = (o: object) => ({ id: 'a', name: 'A', type: 'link' as const, url: 'https://a.com', ...o })
    const errs = validateCardDescriptor(card({ presets: [
      { id: 'p', label: 'P', tabs: [t({}), t({}), t({ id: 'b', url: 'http://x.com' }), t({ id: 'c', type: 'app' })] },
      { id: 'p', label: 'P2', tabs: [] }
    ] }))
    for (const part of ['listed twice', 'repeats tab', 'https url', 'appId']) expect(errs.join(' ')).toContain(part)
  })
})

describe('registry', () => {
  it('accepts names only', () =>
    expect(validateRegistry({ cards: ['freelancer'], suites: ['full-control/slack'] })).toEqual([]))
  it('rejects duplicates and malformed names', () => {
    const errs = validateRegistry({ cards: ['a', 'a'], suites: ['slack', 'full-control/x'] })
    expect(errs.join(' ')).toMatch(/twice/)
    expect(errs.join(' ')).toMatch(/full-control\/slack/)
  })
  it('rejects a non-registry value', () => expect(validateRegistry(null as never)).toHaveLength(1))
})

describe('freelancer presets match the layouts the app uses today', () => {
  it('card.json equals BASE_APP_PRESETS (no drift while both exist)', async () => {
    const { readFileSync } = await import('node:fs')
    const { BASE_APP_PRESETS, DEFAULT_BASE_APP_LAYOUT } = await import('../../../src/shared/base-app-presets')
    const c = JSON.parse(readFileSync('src/cards-collection/freelancer/card.json', 'utf8')) as CardDescriptor
    expect(c.defaultPreset).toBe(DEFAULT_BASE_APP_LAYOUT)
    expect(c.presets.map((p) => p.id)).toEqual(Object.keys(BASE_APP_PRESETS))
    for (const p of c.presets) expect(p.tabs).toEqual(BASE_APP_PRESETS[p.id as keyof typeof BASE_APP_PRESETS])
  })
})
