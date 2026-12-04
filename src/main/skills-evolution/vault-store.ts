import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { safeCardId } from './card-files-store'
import type { SkillCandidate, VaultSkillRecord } from './types'

const defaultVaultDir = (): string => join(homedir(), '.cosmic', 'skills-vault')

function readIndex(vaultDir: string): VaultSkillRecord[] {
  const idxPath = join(vaultDir, 'index.json')
  if (!existsSync(idxPath)) return []
  try {
    const parsed = JSON.parse(readFileSync(idxPath, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeIndex(vaultDir: string, records: VaultSkillRecord[]): void {
  mkdirSync(vaultDir, { recursive: true, mode: 0o700 })
  atomicWriteFileSync(join(vaultDir, 'index.json'), JSON.stringify(records, null, 2), { mode: 0o600 })
}

function renderSkillMarkdown(rec: VaultSkillRecord): string {
  const caseIds = rec.source_case_ids.length > 0 ? `[${rec.source_case_ids.map((c) => `"${c.replace(/"/g, '')}"`).join(', ')}]` : '[]'
  return [
    '---',
    `id: ${rec.id}`,
    `parentScope: ${rec.parentScope}`,
    `originCardId: ${rec.originCardId}`,
    `originLayer: ${rec.originLayer}`,
    `parentCardId: ${rec.parentCardId}`,
    `cardType: ${rec.cardType}`,
    `domain: ${rec.domain}`,
    `source_case_ids: ${caseIds}`,
    `verifiedRuns: ${rec.verifiedRuns}`,
    `retired: ${rec.retired}`,
    `createdAt: ${rec.createdAt}`,
    `updatedAt: ${rec.updatedAt}`,
    '---',
    '',
    '## Cue',
    rec.cue,
    '',
    '## Lesson',
    rec.lesson,
    '',
    '## Evidence',
    rec.evidence,
    ''
  ].join('\n')
}

function writeSkillMarkdown(vaultDir: string, rec: VaultSkillRecord): void {
  const scopeDir = join(vaultDir, safeCardId(rec.parentScope))
  mkdirSync(scopeDir, { recursive: true, mode: 0o700 })
  atomicWriteFileSync(join(scopeDir, `${safeCardId(rec.id)}.md`), renderSkillMarkdown(rec), { mode: 0o600 })
}

/** Saves or updates a validated skill in `~/.cosmic/skills-vault/<parentScope>/<skillId>.md` + `index.json`. */
export function saveVaultSkill(candidate: SkillCandidate, vaultDir = defaultVaultDir()): VaultSkillRecord {
  const now = new Date().toISOString()
  const parentScope = candidate.parentCardId || 'profile-home'
  const index = readIndex(vaultDir)
  const id = candidate.id?.trim() || `sk-${safeCardId(candidate.cardType)}-${Date.now().toString(36)}`
  const existing = index.find((r) => r.id === id)
  const record: VaultSkillRecord = {
    id,
    parentScope,
    originCardId: candidate.originCardId,
    originLayer: candidate.originLayer,
    parentCardId: candidate.parentCardId,
    cardType: candidate.cardType || 'general',
    domain: candidate.domain || 'general',
    source_case_ids: candidate.sourceCaseIds ?? existing?.source_case_ids ?? [candidate.originCardId],
    cue: candidate.cue.trim(),
    lesson: candidate.lesson.trim(),
    evidence: candidate.evidence.trim(),
    verifiedRuns: Math.max(candidate.verifiedRuns, existing?.verifiedRuns ?? 0),
    retired: existing?.retired ?? false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now
  }

  writeSkillMarkdown(vaultDir, record)
  const next = [...index.filter((r) => r.id !== record.id), record]
  writeIndex(vaultDir, next)
  return record
}

/** Lists skills from the persistent Vault, optionally filtered by parentScope, cardType, domain, or active-only. */
export function listVaultSkills(
  filter?: { parentScope?: string; cardType?: string; domain?: string; includeRetired?: boolean },
  vaultDir = defaultVaultDir()
): VaultSkillRecord[] {
  return readIndex(vaultDir).filter((r) => {
    if (!filter?.includeRetired && r.retired) return false
    if (filter?.parentScope && r.parentScope !== filter.parentScope) return false
    if (filter?.cardType && r.cardType !== filter.cardType) return false
    if (filter?.domain && r.domain !== filter.domain) return false
    return true
  })
}

/** Finds active Vault skills matching a newly created or sibling card by cardType or domain. */
export function findMatchingVaultSkills(
  query: { cardType?: string; domain?: string; parentScope?: string },
  vaultDir = defaultVaultDir()
): VaultSkillRecord[] {
  return readIndex(vaultDir).filter((r) => {
    if (r.retired) return false
    if (query.parentScope && r.parentScope !== query.parentScope && r.parentScope !== 'global') return false
    return Boolean((query.cardType && r.cardType === query.cardType) || (query.domain && r.domain === query.domain))
  })
}

/** Marks a skill `retired: true` in both frontmatter `.md` and `index.json` without deleting `.md` truth. */
export function retireVaultSkill(skillId: string, vaultDir = defaultVaultDir()): VaultSkillRecord | null {
  const index = readIndex(vaultDir)
  const found = index.find((r) => r.id === skillId)
  if (!found) return null
  const updated: VaultSkillRecord = { ...found, retired: true, updatedAt: new Date().toISOString() }
  writeSkillMarkdown(vaultDir, updated)
  writeIndex(vaultDir, index.map((r) => (r.id === skillId ? updated : r)))
  return updated
}
