import { AppId, SlackWorkspaceLink, ViewportBounds } from '../../../shared/types'
import { platformCaps } from '../../../shared/suites'
import { ProfileStoreGet, ProfileStoreSet, replaceProfile } from './profile-store-types'

export function createProfileWorkspaceActions(set: ProfileStoreSet, get: ProfileStoreGet) {
  return {
    loadWorkspacesForAll: async (only?: string[]) => {
      const profiles = get().profiles.filter((p) => (only ? only.includes(p.id) : !p.id.startsWith('sys-') && p.accountScope !== 'observer')) // the system's profiles and Observers have no Slack workspaces
      const found: Record<string, SlackWorkspaceLink[]> = {}
      let next = 0
      const worker = async (): Promise<void> => {
        for (let i = next++; i < profiles.length; i = next++) {
          const profile = profiles[i]!
          try { found[profile.id] = await window.api.slack.listWorkspaces(profile.id) } catch { found[profile.id] = [] }
        }
      }
      await Promise.all(Array.from({ length: Math.min(6, profiles.length) }, worker)) // a few at a time
      const workspacesByProfileId = { ...Object.fromEntries(get().profiles.map((p) => [p.id, [] as SlackWorkspaceLink[]])), ...found }
      const activeId = get().activeProfileId
      set({
        workspacesByProfileId,
        ...(activeId ? { workspaces: workspacesByProfileId[activeId] ?? [] } : {})
      })
    },

    connectWorkspace: async (profileId: string) => {
      set({ error: null, loading: true })
      try {
        await window.api.slack.connectWorkspace(profileId)
        await get().loadProfiles()
        await get().loadWorkspaces(profileId)
        set({ loading: false })
      } catch (err) {
        set({ loading: false, error: String(err) })
        throw err
      }
    },

    loadWorkspaces: async (profileId: string) => {
      try {
        const workspaces = await window.api.slack.listWorkspaces(profileId)
        set({
          workspaces,
          workspacesByProfileId: {
            ...get().workspacesByProfileId,
            [profileId]: workspaces
          }
        })
      } catch (err) {
        set({ error: String(err) })
      }
    },

    loadChannels: async (profileId: string, teamId: string) => {
      set({ loading: true, selectedTeamId: teamId })
      try {
        const channels = await window.api.slack.listChannels(profileId, teamId)
        set({ channels, loading: false })
      } catch (err) {
        set({ channels: [], loading: false })
        const message = String(err)
        if (!/No token for profile=/i.test(message)) {
          set({ error: message })
        }
      }
    },

    syncWorkspaces: async (profileId: string, appId: AppId, bounds: ViewportBounds) => {
      set({ error: null, syncingProfileId: profileId })
      try {
        const updated = await window.api.profiles.syncWorkspaces(profileId, appId, bounds)
        set({
          profiles: replaceProfile(get().profiles, updated),
          syncingProfileId: null,
          activeProfileId: profileId,
          activeAppId: appId
        })
      } catch (err) {
        set({ syncingProfileId: null, error: String(err) })
        throw err
      }
    },

    pinFromAvailable: async (profileId: string, appId: AppId, teamId: string) => {
      set({ error: null })
      try {
        const updated = await window.api.profiles.pinFromAvailable(profileId, appId, teamId)
        set({ profiles: replaceProfile(get().profiles, updated) })
      } catch (err) {
        set({ error: String(err) })
        throw err
      }
    },

    unpinWorkspace: async (profileId: string, appId: AppId, teamId: string) => {
      set({ error: null })
      try {
        const updated = await window.api.profiles.unpinWorkspace(profileId, appId, teamId)
        set({ profiles: replaceProfile(get().profiles, updated) })
      } catch (err) {
        set({ error: String(err) })
        throw err
      }
    },

    openWorkspace: async (profileId: string, appId: AppId, teamId: string, bounds: ViewportBounds) => {
      set({ error: null })
      try {
        await window.api.profiles.openWorkspace(profileId, appId, teamId, bounds)
        set({
          activeProfileId: profileId,
          activeAppId: appId,
          channels: [],
          selectedTeamId: teamId
        })
        if (platformCaps(appId).workspaceApi) {
          await get().loadWorkspaces(profileId)
          const apiLinked = (get().workspacesByProfileId[profileId] ?? []).some(
            (w) => w.teamId === teamId
          )
          if (apiLinked) {
            await get().loadChannels(profileId, teamId)
          }
        }
      } catch (err) {
        set({ error: String(err) })
        throw err
      }
    }
  }
}
