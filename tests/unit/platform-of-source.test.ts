import { describe, expect, it } from 'vitest'
import { platformOfSourceId } from '../../src/shared/platforms/platform-of-source'

// Each row reproduces the chain `id.includes('teams') ? 'teams' : id.includes('whatsapp') ? 'whatsapp' : 'slack'`
const OLD_CHAIN = (id: string | null | undefined) =>
  id?.includes('teams') ? 'teams' : id?.includes('whatsapp') ? 'whatsapp' : 'slack'

const CASES: Array<[string | null | undefined, string]> = [
  ['src-synth-teams-p1', 'teams'],
  ['src-synth-whatsapp-p1', 'whatsapp'],
  ['src-synth-slack-p1', 'slack'],
  ['src-p1-teams', 'teams'],
  ['src-p1-whatsapp', 'whatsapp'],
  ['teams-whatsapp-mixed', 'teams'], // teams is checked before whatsapp
  ['whatsapp-teams-mixed', 'teams'],
  ['Teams-Upper', 'slack'], // case-sensitive (xomni-body lowercases first itself)
  ['plain', 'slack'],
  ['', 'slack'],
  [undefined, 'slack'],
  [null, 'slack']
]

describe('platformOfSourceId', () => {
  it.each(CASES)('%s -> %s', (id, expected) => {
    expect(platformOfSourceId(id)).toBe(expected)
    expect(platformOfSourceId(id)).toBe(OLD_CHAIN(id)) // the old inline copy
  })

  it('xomni-body lowercased copy', () => {
    expect(platformOfSourceId('SRC-TEAMS'.toLowerCase())).toBe('teams')
    expect(platformOfSourceId('Src-WhatsApp'.toLowerCase())).toBe('whatsapp')
  })

  it('dashboard.ipc nested chain: payload id first, then source id, then slack', () => {
    const old = (p?: string, s?: string) =>
      p?.includes('teams') ? 'teams' : p?.includes('whatsapp') ? 'whatsapp'
        : s?.includes('teams') ? 'teams' : s?.includes('whatsapp') ? 'whatsapp' : 'slack'
    const ids = [undefined, '', 'x', 'a-teams', 'a-whatsapp']
    for (const p of ids) for (const s of ids) {
      expect(platformOfSourceId(p, platformOfSourceId(s))).toBe(old(p, s))
    }
  })

  it('an explicit platform wins over the id (`source.platform || helper(id)`)', () => {
    const pick = (platform: string | undefined, id: string) => platform || platformOfSourceId(id)
    expect(pick('slack', 'src-teams')).toBe('slack')
    expect(pick(undefined, 'src-teams')).toBe('teams')
    expect(pick('', 'src-whatsapp')).toBe('whatsapp')
  })
})
