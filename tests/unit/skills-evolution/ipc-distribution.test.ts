import { describe, expect, it, vi } from 'vitest'

const handlers = new Map<string, (payload: unknown) => unknown>()
vi.mock('../../../src/main/ipc/handle', () => ({
  handleInvoke: (channel: string, handler: (payload: unknown) => unknown) => { handlers.set(channel, handler) }
}))

// Never touch the real ~/.cosmic/skills-vault/ from a unit test.
vi.mock('../../../src/main/skills-evolution/vault-store', () => ({
  saveVaultSkill: (candidate: { originCardId: string; cue: string; lesson: string; evidence: string; originLayer: string; parentCardId: string; cardType: string; domain: string; verifiedRuns: number }) => ({
    id: 'vault-test-1', parentScope: 'test', originCardId: candidate.originCardId, originLayer: candidate.originLayer, parentCardId: candidate.parentCardId,
    cardType: candidate.cardType, domain: candidate.domain, source_case_ids: [], cue: candidate.cue, lesson: candidate.lesson, evidence: candidate.evidence,
    verifiedRuns: candidate.verifiedRuns, retired: false, createdAt: 'now', updatedAt: 'now'
  }),
  listVaultSkills: () => [],
  retireVaultSkill: () => null
}))

import { IpcChannels } from '../../../src/shared/ipc-contract'
import { registerSkillsEvolutionIpc } from '../../../src/main/skills-evolution/ipc'

const candidate = {
  originCardId: 'l12:freelance-1',
  originLayer: 'L12',
  parentCardId: 'profile-home:ashutosh',
  cardType: 'freelance',
  domain: 'general',
  cue: 'Client asks for a quote before scope is clear',
  lesson: 'Always confirm scope with 3 clarifying questions before quoting',
  evidence: 'Reduced revision requests from 4 to 1 across 3 closed jobs',
  trajectoryClosed: true,
  fellBack: false,
  verifiedRuns: 1
}

describe('registerSkillsEvolutionIpc: real sibling distribution instead of a hardcoded empty list', () => {
  it('asks every matching real sibling project card, not an empty list, when real deps are supplied', async () => {
    const listProjects = vi.fn(async () => [
      { id: 'l12:freelance-1', name: 'Origin', clientName: '', profileId: 'ashutosh', teamId: 't', appId: 'slack', tokenSource: 'manual', cardType: 'freelance' },
      { id: 'l12:freelance-2', name: 'Sibling', clientName: '', profileId: 'ashutosh', teamId: 't', appId: 'slack', tokenSource: 'manual', cardType: 'freelance' }
    ] as never)
    const askChildAgent = vi.fn(async () => ({ answer: 'ACCEPT, this matches my workflow too.' }))

    registerSkillsEvolutionIpc(undefined, { listProjects, askChildAgent })
    const handler = handlers.get(IpcChannels.SkillsProposeToParent)!
    const res = await handler({ candidate }) as { ok: boolean; value: { accepted: boolean; askedChildren: Array<{ cardId: string; accepted: boolean }> } }

    expect(res.ok).toBe(true)
    expect(res.value.accepted).toBe(true)
    expect(listProjects).toHaveBeenCalled()
    expect(askChildAgent).toHaveBeenCalledWith('l12:freelance-2', expect.stringContaining('Cue:'), 'ashutosh')
    expect(res.value.askedChildren).toEqual([{ cardId: 'l12:freelance-2', cardName: 'Sibling', accepted: true, reason: expect.any(String) }])
  })

  it('falls back to an empty sibling list (not a crash) when no distribution deps are supplied', async () => {
    registerSkillsEvolutionIpc(undefined)
    const handler = handlers.get(IpcChannels.SkillsProposeToParent)!
    const res = await handler({ candidate }) as { ok: boolean; value: { accepted: boolean; askedChildren: unknown[] } }
    expect(res.ok).toBe(true)
    expect(res.value.accepted).toBe(true)
    expect(res.value.askedChildren).toEqual([])
  })
})
