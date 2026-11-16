import { log } from '../logging'
import type { ProfileStore } from './profile-store'

/**
 * Startup cleanup of profile workspace lists (moved unchanged from main/index.ts): removes a
 * card-only workspace that leaked into global profiles and repairs placeholder workspace names.
 * Throws on unexpected errors; the caller logs them.
 */
export async function cleanProfileWorkspaces(profileStore: ProfileStore): Promise<void> {
  // Clean up any card-only workspaces that mistakenly leaked into global profiles
  try {
    const allProfiles = await profileStore.list()
    for (const p of allProfiles) {
      const slack = p.apps.slack
      if (slack?.availableWorkspaces?.length) {
        const cleaned = slack.availableWorkspaces.filter((w) => w.teamId !== 'T0C6YS80MPZ')
        if (cleaned.length !== slack.availableWorkspaces.length) {
          await profileStore.setAvailableWorkspaces(p.id, 'slack', cleaned)
          log.info('[profiles] isolated card-only workspace from profile availableWorkspaces', {
            profileId: p.id
          })
        }
      }
    }
  } catch (cleanErr) {
    log.warn('[profiles] profile workspace isolation cleanup warning', { err: String(cleanErr) })
  }
  const profiles = await profileStore.list()
  for (const p of profiles) {
    const slack = p.apps.slack
    if (slack && slack.availableWorkspaces) {
      for (const ws of slack.availableWorkspaces) {
        if (
          ws.teamName &&
          (/\d+\s+new\s+items?/i.test(ws.teamName) ||
            ws.teamName === 'unknown' ||
            ws.teamName === '1 new item')
        ) {
          const targetName = ws.teamDomain || ws.teamId
          await profileStore.upsertAvailable(p.id, 'slack', {
            ...ws,
            teamName: targetName,
            teamDomain: ws.teamDomain || 'agentworkworld'
          })
          log.info('[profiles] cleaned placeholder workspace name', {
            profileId: p.id,
            teamId: ws.teamId,
            targetName
          })
        }
      }
    }
  }
}
