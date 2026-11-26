import type { DashboardProject } from '../../shared/dashboard-contract'
import { createFromLevelBase } from '../../shared/card-levels'
import type { Profile } from '../../shared/types'
import { profileHomeIdForProfile } from '../../shared/profile-home'
import { buildCardProject } from '../../shared/create-card'
import type { MonitorStore } from '../dashboard/monitor-store'
import type { ProfileStore } from './profile-store'

function isSystemProfile(p: Profile): boolean {
  return p.accountScope === 'observer' || p.id.startsWith('sys-')
}

/** Ensures a single profile has its own Profile Home (`smart_ai`) card in `monitorStore`. */
export async function ensureProfileHomeCard(monitorStore: MonitorStore, profile: Profile): Promise<void> {
  if (isSystemProfile(profile)) return
  const existing = 'listAllProjects' in monitorStore && typeof (monitorStore as { listAllProjects?: () => Promise<DashboardProject[]> }).listAllProjects === 'function'
    ? await (monitorStore as { listAllProjects: () => Promise<DashboardProject[]> }).listAllProjects()
    : await monitorStore.listProjects()
  if (existing.some((c) => c.cardType === 'smart_ai' && c.profileId === profile.id)) return
  const id = profileHomeIdForProfile(profile.id)
  const base = buildCardProject({ name: 'Profile Home', profile })
  const lvl = createFromLevelBase('L11', { id, name: 'Profile Home', parentId: profile.id })
  const project: DashboardProject = {
    ...base,
    id,
    level: 'L11',
    baseId: 'L11',
    customFields: lvl.customFields,
    name: 'Profile Home',
    clientName: profile.customName || profile.displayName || 'Profile Home',
    profileId: profile.id,
    companyId: profile.companyId,
    teamId: `pending-${id}`,
    teamName: 'Profile Home',
    cardType: 'smart_ai'
  }
  await monitorStore.upsertProject({ project })
}

/** Ensures a newly created profile has its Profile Home card and broadcasts the snapshot. */
export async function syncCreatedProfileHome(
  deps: { monitorStore?: MonitorStore; broadcastSnapshot?: () => Promise<void> },
  profile: Profile
): Promise<void> {
  if (!deps.monitorStore) return
  try {
    await ensureProfileHomeCard(deps.monitorStore, profile)
    await deps.broadcastSnapshot?.()
  } catch { /* non-fatal */ }
}

/** Ensures all existing non-system, non-observer profiles have a Profile Home (`smart_ai`) card. */
export async function ensureProfileHomeCardsForAll(profileStore: ProfileStore, monitorStore: MonitorStore): Promise<void> {
  const res = 'listAll' in profileStore && typeof (profileStore as { listAll?: () => Promise<Profile[] | { profiles: Profile[] }> }).listAll === 'function'
    ? await (profileStore as { listAll: () => Promise<Profile[] | { profiles: Profile[] }> }).listAll()
    : await profileStore.list()
  const profiles = Array.isArray(res) ? res : res.profiles
  for (const profile of profiles) {
    await ensureProfileHomeCard(monitorStore, profile)
  }
}
