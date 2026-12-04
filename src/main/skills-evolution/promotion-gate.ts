import type { PromotionGateResult, SkillCandidate, SkillOriginLayer } from './types'

const LAYER_ORDER: Record<SkillOriginLayer, number> = {
  L1: 1, L2: 2, L3: 3, L4: 4, L5: 5, L6: 6, L7: 7, L8: 8, L9: 9, L10: 10, L11: 11, L12: 12
}

const TRIVIAL_LESSONS = new Set([
  'be careful',
  'try harder',
  'do better',
  'check logs',
  'fix error',
  'retry again',
  'pay attention'
])

/**
 * Evaluates a candidate skill against the Strict 5-Gate Promotion Bar:
 * 1. Structured `{ cue, lesson, evidence }`
 * 2. Closed trajectory (`trajectoryClosed === true`)
 * 3. Non-triviality (rejects generic/short fluff)
 * 4. No fallback / regression (`fellBack === false`)
 * 5. Verified runs (`>= 1` for L12->L11; `>= 2` child cards OR `>= 3` closed trajectories for L11->L10/L8 domain-general escalation, never person-private data).
 */
export function evaluatePromotionBar(candidate: SkillCandidate, targetLayer: SkillOriginLayer = 'L11'): PromotionGateResult {
  const cue = candidate.cue.trim()
  const lesson = candidate.lesson.trim()
  const evidence = candidate.evidence.trim()

  const hasCueLessonEvidence = cue.length >= 8 && lesson.length >= 12 && evidence.length >= 8
  const trajectoryClosed = candidate.trajectoryClosed === true
  const nonTrivial = lesson.length >= 16 && !TRIVIAL_LESSONS.has(lesson.toLowerCase().replace(/[.!]+$/, ''))
  const noFallbackRegression = candidate.fellBack === false

  const isHigherEscalation = LAYER_ORDER[targetLayer] < LAYER_ORDER.L11
  const noPrivateLeak = !isHigherEscalation || candidate.containsPrivatePersonData !== true
  const childCount = new Set(candidate.childCardIds ?? [candidate.originCardId]).size
  const closedCount = candidate.closedTrajectories ?? candidate.verifiedRuns

  const verifiedEvidenceBar = isHigherEscalation
    ? candidate.domainGeneral !== false && (childCount >= 2 || closedCount >= 3)
    : candidate.verifiedRuns >= 1

  const reasons: string[] = []
  if (!hasCueLessonEvidence) reasons.push('Missing or too-short {cue, lesson, evidence} fields.')
  if (!trajectoryClosed) reasons.push('Trajectory is not closed yet.')
  if (!nonTrivial) reasons.push('Lesson is trivial or generic boilerplate.')
  if (!noFallbackRegression) reasons.push('Run fell back or regressed.')
  if (!noPrivateLeak) reasons.push('Person-private data cannot escalate above L11.')
  if (!verifiedEvidenceBar) {
    reasons.push(
      isHigherEscalation
        ? 'Upward escalation above L11 requires domain-general skill with >= 2 child cards or >= 3 closed trajectories.'
        : 'Requires >= 1 verified run.'
    )
  }

  return {
    passed: hasCueLessonEvidence && trajectoryClosed && nonTrivial && noFallbackRegression && verifiedEvidenceBar && noPrivateLeak,
    targetLayer,
    checks: {
      hasCueLessonEvidence,
      trajectoryClosed,
      nonTrivial,
      noFallbackRegression,
      verifiedEvidenceBar,
      noPrivateLeak
    },
    reasons
  }
}
