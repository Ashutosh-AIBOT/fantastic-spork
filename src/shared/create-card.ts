import { CARD_TYPES } from './card-types'
import { createFromLevelBase } from './card-levels'
import type { DashboardProject, ProjectCardType } from './dashboard-contract'
import { isIndividualProfile } from './contracts/profiles'
import type { Profile } from './types'

/** The profile a new card goes into: the one you are in when it is an Individual profile, otherwise the first Individual profile; null when there is none. */
export function pickCardProfile(profiles: readonly Profile[], activeProfileId: string | null | undefined): Profile | null {
  const individual = profiles.filter(isIndividualProfile)
  return individual.find((p) => p.id === activeProfileId) ?? individual[0] ?? null
}

const pending = (teamId: string | undefined): boolean => !teamId || teamId.startsWith('team-') || teamId === 'team' || teamId === 'T-PENDING'

/** A new card of a built type (Freelancing unless told otherwise): named by the person, in the given profile. The Slack workspace is the profile's real one when it has one, otherwise a pending id. */
export function buildCardProject(input: {
  name: string
  profile: Profile
  cardType?: ProjectCardType
  clientName?: string
  description?: string
  platforms?: readonly string[]
  customFields?: Record<string, string>
  now?: () => number
  random?: () => number
}): DashboardProject {
  const cardType = input.cardType ?? 'freelance'
  if (!CARD_TYPES.some((t) => t.id === cardType && t.ready && !t.system)) throw new Error('This card type is coming soon and can not be created yet.')
  const now = input.now ?? Date.now
  const random = input.random ?? Math.random
  const name = input.name.trim()
  const at = new Date(now()).toISOString()
  const id = `proj-${now().toString(36)}-${random().toString(36).slice(2, 6)}`
  const base = createFromLevelBase('L12', { id, name, parentId: input.profile.id, kind: cardType, customFields: input.customFields })
  const slack = input.profile.apps?.slack
  const real = slack?.availableWorkspaces?.find((w) => !pending(w.teamId)) ?? slack?.pinnedWorkspaces?.find((w) => !pending(w.teamId))
  const powers: NonNullable<DashboardProject['powers']> = cardType === 'auto_job_apply' ? { naukri: { enabled: true, addedAt: at, status: 'added' } } : {}
  for (const plat of input.platforms ?? []) {
    const clean = plat.trim().toLowerCase()
    if (clean) powers[clean] = { enabled: true, addedAt: at, status: 'added' }
  }
  const desc = input.description?.trim()
  return {
    id, level: 'L12', baseId: 'L12', customFields: base.customFields,
    name, ...(desc ? { description: desc } : {}), clientName: input.clientName?.trim() || name, profileId: input.profile.id,
    teamId: real?.teamId ?? `pending-${id}`, teamName: real?.teamName ?? name,
    appId: 'slack', tokenSource: 'oauth', sourcePreference: 'browser_only', sources: [], monitors: [],
    // A new card starts with no powers switched on (or requested platforms): Slack, Teams, WhatsApp and the rest work seamlessly once added.
    powers, cardType, createdAt: at
  }
}
