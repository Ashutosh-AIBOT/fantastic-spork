import { describe, expect, it } from 'vitest'
import { MODES, modeAllowed, parseBudget, parseSlash } from '../../src/shared/answer-modes'

describe('answer modes', () => {
  it('lists the four modes in the fixed order', () => {
    expect(MODES.map((m) => m.id)).toEqual(['fast', 'toolkit', 'deep', 'timeline'])
    expect(MODES.find((m) => m.id === 'deep')).toMatchObject({ needsCloud: true, defaultBudgetSec: 180, maxBudgetSec: 1800 })
    expect(MODES.find((m) => m.id === 'fast')).toMatchObject({ needsCloud: false, defaultBudgetSec: null })
  })
  it('parses a time budget', () => {
    expect(parseBudget('2m')).toBe(120)
    expect(parseBudget('30s')).toBe(30)
    expect(parseBudget('5')).toBe(300)
    expect(parseBudget('99m')).toBe(1800)
    expect(parseBudget('1h')).toBe(1800)
    expect(parseBudget('abc')).toBeNull()
    expect(parseBudget('0')).toBeNull()
    expect(parseBudget('')).toBeNull()
  })
  it('parses a slash command at the start of a message', () => {
    expect(parseSlash('/deep 5m what is new in AI')).toEqual({ mode: 'deep', budgetSec: 300, rest: 'what is new in AI' })
    expect(parseSlash('/deep what is new')).toEqual({ mode: 'deep', rest: 'what is new' })
    expect(parseSlash('/budget 10m hello')).toEqual({ budgetSec: 600, rest: 'hello' })
    expect(parseSlash('/timeline')).toEqual({ mode: 'timeline', rest: '' })
    expect(parseSlash('/api free weather')).toEqual({ mode: 'toolkit', toolHint: 'api', rest: 'free weather' })
    expect(parseSlash('/mcp github')).toEqual({ mode: 'toolkit', toolHint: 'mcp', rest: 'github' })
    expect(parseSlash('/connect list my issues')).toEqual({ mode: 'toolkit', toolHint: 'connect', rest: 'list my issues' })
    expect(parseSlash('hello /deep')).toEqual({ rest: 'hello /deep' })
    expect(parseSlash('/unknown thing')).toEqual({ rest: '/unknown thing' })
  })
  it('says which modes each AI mode allows', () => {
    expect(modeAllowed('fast', 'local')).toEqual({ ok: true })
    expect(modeAllowed('toolkit', 'local')).toEqual({ ok: true })
    const refused = modeAllowed('deep', 'local')
    expect(refused.ok).toBe(false)
    expect(refused.reason).toContain('cloud model')
    expect(modeAllowed('timeline', 'local').ok).toBe(false)
    expect(modeAllowed('timeline', 'hybrid')).toEqual({ ok: true })
    expect(modeAllowed('deep', 'cloud')).toEqual({ ok: true })
  })
})
