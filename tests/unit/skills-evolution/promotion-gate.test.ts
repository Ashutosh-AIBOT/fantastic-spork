import { describe, expect, it } from 'vitest'
import { evaluatePromotionBar } from '../../../src/main/skills-evolution/promotion-gate'
import type { SkillCandidate } from '../../../src/main/skills-evolution/types'

const baseCandidate: SkillCandidate = {
  originCardId: 'proj-1',
  originLayer: 'L12',
  parentCardId: 'profile-home:ashutosh',
  cardType: 'freelance',
  domain: 'coding',
  cue: 'When running vitest after editing TypeScript files',
  lesson: 'Run npm run typecheck before vitest to catch schema mismatches early.',
  evidence: 'Caught 4 PropSchema integer mismatches in task-2659 before runtime.',
  trajectoryClosed: true,
  fellBack: false,
  verifiedRuns: 1
}

describe('evaluatePromotionBar (5-Gate Bar)', () => {
  it('passes L12 -> L11 when all 5 gates succeed', () => {
    const res = evaluatePromotionBar(baseCandidate, 'L11')
    expect(res.passed).toBe(true)
    expect(res.reasons).toEqual([])
  })

  it('blocks trivial lessons, open trajectories, and fallback regressions', () => {
    const res = evaluatePromotionBar({
      ...baseCandidate,
      lesson: 'try harder',
      trajectoryClosed: false,
      fellBack: true,
      verifiedRuns: 0
    }, 'L11')
    expect(res.passed).toBe(false)
    expect(res.checks.trajectoryClosed).toBe(false)
    expect(res.checks.nonTrivial).toBe(false)
    expect(res.checks.noFallbackRegression).toBe(false)
    expect(res.checks.verifiedEvidenceBar).toBe(false)
  })

  it('requires higher evidence and blocks private person data for L11 -> L10/L8 escalation', () => {
    const tooSmall = evaluatePromotionBar({ ...baseCandidate, originLayer: 'L11', verifiedRuns: 1 }, 'L8')
    expect(tooSmall.passed).toBe(false)

    const privateLeak = evaluatePromotionBar({
      ...baseCandidate,
      originLayer: 'L11',
      verifiedRuns: 3,
      closedTrajectories: 3,
      containsPrivatePersonData: true
    }, 'L8')
    expect(privateLeak.passed).toBe(false)

    const validHigher = evaluatePromotionBar({
      ...baseCandidate,
      originLayer: 'L11',
      verifiedRuns: 3,
      closedTrajectories: 3,
      domainGeneral: true,
      containsPrivatePersonData: false
    }, 'L8')
    expect(validHigher.passed).toBe(true)
  })
})
