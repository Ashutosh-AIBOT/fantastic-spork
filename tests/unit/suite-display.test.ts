import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BUILTIN_SUITES, suiteAccent, suiteIcon, suiteName, suiteShortName, validateManifest } from '../../src/shared/suites'

const FULL_CONTROL = join(__dirname, '../../src/All-Scrapping/suites-collection/full-control')

describe('suite display helpers', () => {
  it.each([
    ['slack', 'Slack', 'Slack', '💬', '#a855f7'],
    ['teams', 'Microsoft Teams', 'Teams', '👥', '#3b82f6'],
    ['whatsapp', 'WhatsApp', 'WhatsApp', '📱', '#22c55e'],
    ['agentwork', 'AgentWork', 'AgentWork', '⚡', '#a855f7']
  ])('%s', (id, name, shortName, icon, accent) => {
    expect(suiteName(id)).toBe(name)
    expect(suiteShortName(id)).toBe(shortName)
    expect(suiteIcon(id)).toBe(icon)
    expect(suiteAccent(id)).toBe(accent)
  })

  it('unknown ids get a neutral default or the given fallback', () => {
    expect(suiteName('upwork')).toBe('upwork')
    expect(suiteName('upwork', 'Upwork')).toBe('Upwork')
    expect(suiteShortName('discord')).toBe('discord')
    expect(suiteIcon('upwork')).toBe('🔌')
    expect(suiteIcon('upwork', '⚡')).toBe('⚡')
    expect(suiteAccent('upwork')).toBe('#64748b')
    expect(suiteAccent('discord', '#5865f2')).toBe('#5865f2')
    expect(suiteName('')).toBe('')
  })

  it('every builtin manifest is valid and has an accent', () => {
    for (const m of BUILTIN_SUITES) {
      expect(validateManifest(m)).toEqual([])
      expect(m.accent).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('rejects a bad accent', () => {
    const m = { ...BUILTIN_SUITES[0]!, accent: 'purple' }
    expect(validateManifest(m).join()).toMatch(/accent/)
  })

  it.each(['slack', 'teams', 'whatsapp', 'agentwork'])('suite.json of %s matches the builtin manifest', (id) => {
    const json = JSON.parse(readFileSync(join(FULL_CONTROL, id, 'suite.json'), 'utf8')) as { name: string; icon: string }
    expect(json.name).toBe(suiteName(id))
    expect(json.icon).toBe(suiteIcon(id))
  })
})
