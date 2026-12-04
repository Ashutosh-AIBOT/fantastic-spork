import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readCardFile } from '../../../src/main/skills-evolution/card-files-store'
import { submitSkillToParent } from '../../../src/main/skills-evolution/parent-distributor'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
})

describe('No-bypass parent distribution via askChildAgent', () => {
  it('saves to Vault and attaches inherited-skills.md only to siblings that accept', async () => {
    const root = mkdtempSync(join(tmpdir(), 'dist-test-'))
    temps.push(root)
    const filesDirs = { xomniDir: join(root, 'xomni'), guardrailsDir: join(root, 'guardrails') }
    const asked: string[] = []

    const out = await submitSkillToParent({
      originCardId: 'proj-origin',
      originLayer: 'L12',
      parentCardId: 'profile-home:ashutosh',
      cardType: 'freelance',
      domain: 'coding',
      cue: 'When modifying MCP tool schemas',
      lesson: 'Use integer instead of number in PropSchema definitions.',
      evidence: 'Fixed TS2322 in skills-evolution.ts.',
      trajectoryClosed: true,
      fellBack: false,
      verifiedRuns: 1
    }, {
      personId: 'ashutosh',
      vaultDir: join(root, 'vault'),
      filesDirs,
      listSiblingCards: async () => [
        { id: 'proj-origin', name: 'Origin', profileId: 'ashutosh', cardType: 'freelance', workflowStatus: 'active' } as never,
        { id: 'proj-accept', name: 'Accepting Project', profileId: 'ashutosh', cardType: 'freelance', workflowStatus: 'active' } as never,
        { id: 'proj-reject', name: 'Rejecting Project', profileId: 'ashutosh', cardType: 'freelance', workflowStatus: 'active' } as never
      ],
      askChildAgent: async (childId) => {
        asked.push(childId)
        return { answer: childId === 'proj-reject' ? 'DECLINE: conflicts with local rule' : 'ACCEPT: useful for this project' }
      }
    }, 'L11')

    expect(out.accepted).toBe(true)
    expect(asked).toEqual(['proj-accept', 'proj-reject'])
    expect(readCardFile('proj-accept', 'inherited-skills.md', filesDirs).content).toContain('Use integer instead of number')
    expect(readCardFile('proj-reject', 'inherited-skills.md', filesDirs).content).not.toContain('Use integer instead of number')
  })
})
