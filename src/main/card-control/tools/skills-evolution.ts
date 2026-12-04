import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'
import { evaluatePromotionBar } from '../../skills-evolution/promotion-gate'
import { retireInheritedSkillOnCard, submitSkillToParent } from '../../skills-evolution/parent-distributor'
import { listVaultSkills, retireVaultSkill } from '../../skills-evolution/vault-store'
import type { SkillCandidate, SkillOriginLayer } from '../../skills-evolution/types'

/**
 * Multi-layer self-evolution MCP tools:
 * - `skill_evaluate_bar`: check a candidate skill against the Strict 5-Gate Bar
 * - `skill_propose_to_parent`: submit a candidate skill to parent (never directly to siblings)
 * - `skill_parent_review_distribute`: parent-only review & A2A distribution to matching children
 * - `skill_vault_list`: list preserved skills in `~/.cosmic/skills-vault/`
 * - `skill_retire_inherited`: retire an inherited skill on this card or in Vault (`retired: true`)
 */
export function skillsEvolutionTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'skill_evaluate_bar',
      title: 'Evaluate a candidate skill against the 5-Gate Promotion Bar',
      tier: 'read',
      cardPack: true,
      description: 'Checks {cue, lesson, evidence}, closed trajectory, non-triviality, no fallback/regression, and verified run count.',
      input: {
        type: 'object',
        properties: {
          cue: { type: 'string' },
          lesson: { type: 'string' },
          evidence: { type: 'string' },
          cardType: { type: 'string' },
          domain: { type: 'string' },
          trajectoryClosed: { type: 'boolean' },
          fellBack: { type: 'boolean' },
          verifiedRuns: { type: 'integer' },
          targetLayer: { type: 'string' },
          childCardIds: { type: 'array', items: { type: 'string' } },
          closedTrajectories: { type: 'integer' },
          containsPrivatePersonData: { type: 'boolean' },
          domainGeneral: { type: 'boolean' }
        },
        required: ['cue', 'lesson', 'evidence']
      },
      run: async (a, ctx) => {
        const candidate: SkillCandidate = {
          originCardId: ctx.card?.id ?? ctx.personId,
          originLayer: (ctx.card?.level ?? 'L12') as SkillOriginLayer,
          parentCardId: `profile-home:${ctx.personId}`,
          cardType: String(a.cardType ?? ctx.card?.cardType ?? 'freelance'),
          domain: String(a.domain ?? 'general'),
          cue: String(a.cue ?? ''),
          lesson: String(a.lesson ?? ''),
          evidence: String(a.evidence ?? ''),
          trajectoryClosed: a.trajectoryClosed !== false,
          fellBack: a.fellBack === true,
          verifiedRuns: Number(a.verifiedRuns ?? 1),
          ...(Array.isArray(a.childCardIds) ? { childCardIds: a.childCardIds.map(String) } : {}),
          ...(a.closedTrajectories !== undefined ? { closedTrajectories: Number(a.closedTrajectories) } : {}),
          containsPrivatePersonData: a.containsPrivatePersonData === true,
          domainGeneral: a.domainGeneral !== false
        }
        return evaluatePromotionBar(candidate, (a.targetLayer as SkillOriginLayer) ?? 'L11')
      }
    },
    {
      name: 'skill_propose_to_parent',
      title: 'Propose a learned skill to parent agent (never directly to siblings)',
      tier: 'write',
      cardPack: true,
      description: 'Submits a validated skill to the parent card agent, which evaluates the 5-gate bar, persists to Vault, and asks matching siblings via ask_card_agent.',
      input: {
        type: 'object',
        properties: {
          cue: { type: 'string' },
          lesson: { type: 'string' },
          evidence: { type: 'string' },
          cardType: { type: 'string' },
          domain: { type: 'string' },
          verifiedRuns: { type: 'integer' },
          trajectoryClosed: { type: 'boolean' },
          fellBack: { type: 'boolean' },
          targetLayer: { type: 'string' }
        },
        required: ['cue', 'lesson', 'evidence']
      },
      run: async (a, ctx) => {
        const candidate: SkillCandidate = {
          originCardId: ctx.card?.id ?? ctx.personId,
          originLayer: (ctx.card?.level ?? 'L12') as SkillOriginLayer,
          parentCardId: `profile-home:${ctx.personId}`,
          cardType: String(a.cardType ?? ctx.card?.cardType ?? 'freelance'),
          domain: String(a.domain ?? 'general'),
          cue: String(a.cue ?? ''),
          lesson: String(a.lesson ?? ''),
          evidence: String(a.evidence ?? ''),
          trajectoryClosed: a.trajectoryClosed !== false,
          fellBack: a.fellBack === true,
          verifiedRuns: Number(a.verifiedRuns ?? 1)
        }
        return submitSkillToParent(candidate, {
          personId: ctx.personId,
          listSiblingCards: () => d.projects.list(),
          askChildAgent: async (childId, q, personId) => {
            if (!d.cardAgents) return { answer: 'ACCEPT (no interactive runner)' }
            return d.cardAgents.ask(childId, q, personId)
          }
        }, (a.targetLayer as SkillOriginLayer) ?? 'L11')
      }
    },
    {
      name: 'skill_parent_review_distribute',
      title: 'Parent review & A2A distribution of a Vault skill',
      tier: 'write',
      description: 'Parent agent evaluates a skill and distributes to matching active child cards via ask_card_agent.',
      input: {
        type: 'object',
        properties: {
          originCardId: { type: 'string' },
          cue: { type: 'string' },
          lesson: { type: 'string' },
          evidence: { type: 'string' },
          cardType: { type: 'string' },
          domain: { type: 'string' },
          verifiedRuns: { type: 'integer' },
          targetLayer: { type: 'string' }
        },
        required: ['cue', 'lesson', 'evidence']
      },
      run: async (a, ctx) => {
        const candidate: SkillCandidate = {
          originCardId: String(a.originCardId ?? ctx.card?.id ?? ctx.personId),
          originLayer: 'L12',
          parentCardId: ctx.card?.id ?? `profile-home:${ctx.personId}`,
          cardType: String(a.cardType ?? 'freelance'),
          domain: String(a.domain ?? 'general'),
          cue: String(a.cue ?? ''),
          lesson: String(a.lesson ?? ''),
          evidence: String(a.evidence ?? ''),
          trajectoryClosed: true,
          fellBack: false,
          verifiedRuns: Number(a.verifiedRuns ?? 1)
        }
        return submitSkillToParent(candidate, {
          personId: ctx.personId,
          listSiblingCards: () => d.projects.list(),
          askChildAgent: async (childId, q, personId) => {
            if (!d.cardAgents) return { answer: 'ACCEPT' }
            return d.cardAgents.ask(childId, q, personId)
          }
        }, (a.targetLayer as SkillOriginLayer) ?? 'L11')
      }
    },
    {
      name: 'skill_vault_list',
      title: 'List preserved skills in the persistent Skills Vault',
      tier: 'read',
      cardPack: true,
      description: 'Lists validated skills in ~/.cosmic/skills-vault/ (persists even after child cards are deleted).',
      input: {
        type: 'object',
        properties: {
          cardType: { type: 'string' },
          domain: { type: 'string' },
          includeRetired: { type: 'boolean' }
        }
      },
      run: async (a) => listVaultSkills({
        ...(typeof a.cardType === 'string' && a.cardType ? { cardType: a.cardType } : {}),
        ...(typeof a.domain === 'string' && a.domain ? { domain: a.domain } : {}),
        includeRetired: a.includeRetired === true
      })
    },
    {
      name: 'skill_retire_inherited',
      title: 'Retire an inherited skill locally or in Vault',
      tier: 'write',
      cardPack: true,
      description: 'Marks an inherited skill as retired (never deletes Vault .md truth).',
      input: {
        type: 'object',
        properties: {
          skillId: { type: 'string' },
          vaultWide: { type: 'boolean' }
        },
        required: ['skillId']
      },
      run: async (a, ctx) => {
        const skillId = String(a.skillId ?? '').trim()
        const cardId = ctx.card?.id ?? ctx.personId
        const localRetired = retireInheritedSkillOnCard(cardId, skillId)
        const vaultRetired = a.vaultWide === true ? retireVaultSkill(skillId) : null
        return { skillId, cardId, localRetired, vaultRetired: Boolean(vaultRetired) }
      }
    },
    {
      name: 'mirror_evening_improvement',
      title: 'Apply an approved evening log improvement',
      tier: 'write',
      cardPack: true,
      description: 'Records an approved evening log improvement or correlation in the card Xomni workspace.',
      input: {
        type: 'object',
        properties: {
          cardId: { type: 'string' },
          day: { type: 'string' },
          improvementId: { type: 'string' },
          why: { type: 'string' },
          who: { type: 'string' }
        }
      },
      run: async (a, ctx) => {
        const cardId = String(a.cardId ?? ctx.card?.id ?? ctx.personId)
        const day = String(a.day ?? new Date().toISOString().slice(0, 10))
        const { recordEveningIssue } = await import('../../skills-evolution/evening-issues')
        const entry = recordEveningIssue(cardId, {
          date: day,
          severity: a.who === 'code' ? 'high' : 'low',
          issue: String(a.improvementId ?? 'Evening improvement'),
          rootCause: String(a.why ?? 'Approved from evening log research'),
          fixApplied: 'Approved and applied via CardControl',
          status: 'fixed'
        })
        return { applied: true, cardId, day, issueId: entry.id }
      }
    }
  ]
}
