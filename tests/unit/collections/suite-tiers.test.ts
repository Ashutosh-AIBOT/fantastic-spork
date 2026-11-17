import { describe, expect, it } from 'vitest'
import { validateSuiteDescriptor } from '../../../src/shared/collections/validate'
import { SUITE_SLOTS, type SuiteDescriptor } from '../../../src/shared/collections/types'

const base: SuiteDescriptor = {
  id: 'my-site', group: 'full-control', name: 'My Site', version: '1.0.0', icon: '🔌',
  urlPatterns: [{ host: 'app.example.com' }],
  provides: ['session', 'observability', 'control-page', 'logs', 'agent', 'permissions', 'health'],
  permissions: [], needsLogin: true
}
const allGeneric = Object.fromEntries(SUITE_SLOTS.map((s) => [s, 'generic'])) as SuiteDescriptor['slots']

describe('suite tiers and slots', () => {
  it('a suite with no tier is valid (tier not declared yet)', () => expect(validateSuiteDescriptor(base)).toEqual([]))
  it('tier 0 and 1 need no slots', () => {
    expect(validateSuiteDescriptor({ ...base, tier: 0 })).toEqual([])
    expect(validateSuiteDescriptor({ ...base, tier: 1 })).toEqual([])
  })
  it('tier 2 must supply or mark every slot', () => {
    const errors = validateSuiteDescriptor({ ...base, tier: 2 })
    expect(errors).toHaveLength(SUITE_SLOTS.length)
    expect(errors[0]).toContain('slot "controlPage"')
  })
  it('tier 2 passes with modules and generic slots mixed', () => {
    const modules = { 'slot.controlPage': 'renderer/control-page' }
    const { controlPage: _skip, ...generic } = allGeneric as Record<string, 'generic'>
    expect(validateSuiteDescriptor({ ...base, tier: 2, modules, slots: generic })).toEqual([])
  })
  it('refuses a bad tier, an unknown slot and a module path that leaves the suite', () => {
    expect(validateSuiteDescriptor({ ...base, tier: 7 as never })).toContain('tier must be a number from 0 to 4.')
    expect(validateSuiteDescriptor({ ...base, slots: { nope: 'generic' } as never }).join(' ')).toContain('"nope" is not known')
    expect(validateSuiteDescriptor({ ...base, modules: { a: '../x' } }).join(' ')).toContain('inside the suite folder')
  })
})
