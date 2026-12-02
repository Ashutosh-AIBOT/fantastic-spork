import { create } from 'zustand'
import { profileKind } from '../../../shared/contracts/profiles'
import { createProfileAuthActions } from './profile-auth-actions'
import { ProfileState, replaceProfile } from './profile-store-types'
import { createProfileWorkspaceActions } from './profile-workspace-actions'

export const useProfileStore = create<ProfileState>((set, get) => ({
  profiles: [],
  activeProfileId: null,
  activeAppId: null,
  workspaces: [],
  workspacesByProfileId: {},
  channels: [],
  selectedTeamId: null,
  loading: false,
  syncingProfileId: null,
  error: null,

  clearError: () => set({ error: null }),

  clearActiveApp: () => set({ activeAppId: null, channels: [], selectedTeamId: null }),

  applySessionStatus: (profileId, appId, sessionStatus) => {
    const current = get().profiles.find((p) => p.id === profileId)
    if (!current || current.apps[appId].sessionStatus === sessionStatus) {
      return
    }
    set({
      profiles: get().profiles.map((p) =>
        p.id === profileId
          ? {
              ...p,
              apps: {
                ...p.apps,
                [appId]: { ...p.apps[appId], sessionStatus }
              }
            }
          : p
      )
    })
  },

  applyProfileUpdate: (updated) => {
    const prev = get().profiles.find((p) => p.id === updated.id)
    if (prev === updated) return
    set({ profiles: replaceProfile(get().profiles, updated) })
  },

  loadProfiles: async () => {
    set({ loading: true, error: null })
    try {
      const profiles = await window.api.profiles.list()
      const currentActive = get().activeProfileId
      const currentProfile = profiles.find((p) => p.id === currentActive)
      const firstReal = profiles.find((p) => profileKind(p) !== 'observer') ?? profiles[0]
      const defaultActive =
        currentProfile && (profileKind(currentProfile) !== 'observer' || profileKind(firstReal) === 'observer')
          ? currentActive
          : (firstReal?.id ?? null)
      set({ profiles, activeProfileId: defaultActive, loading: false })
      await get().loadWorkspacesForAll()
    } catch (err) {
      set({ loading: false, error: String(err) })
    }
  },

  createProfile: async (displayName: string, companyId?: string) => {
    set({ error: null })
    try {
      const profile = await window.api.profiles.create(displayName, companyId)
      const existing = get().profiles.find((p) => p.id === profile.id)
      set({
        profiles: existing
          ? get().profiles.map((p) => (p.id === profile.id ? profile : p))
          : [...get().profiles, profile],
        workspacesByProfileId: {
          ...get().workspacesByProfileId,
          [profile.id]: get().workspacesByProfileId[profile.id] ?? []
        },
        activeProfileId: profile.id,
        activeAppId: null,
        channels: [],
        selectedTeamId: null,
        workspaces: get().workspacesByProfileId[profile.id] ?? []
      })
      return profile
    } catch (err) {
      set({ error: String(err) })
      throw err
    }
  },

  deleteUnsignedDuplicates: async () => {
    set({ error: null })
    try {
      const profiles = await window.api.profiles.deleteUnsignedDuplicates()
      const activeStill = profiles.some((p) => p.id === get().activeProfileId)
      set({
        profiles,
        ...(activeStill
          ? {}
          : {
              activeProfileId: null,
              activeAppId: null,
              workspaces: [],
              channels: [],
              selectedTeamId: null
            })
      })
    } catch (err) {
      set({ error: String(err) })
      throw err
    }
  },

  clearStuckAuth: async () => {
    const profiles = await window.api.profiles.clearStuckAuth()
    set({ profiles })
  },

  deleteProfile: async (profileId: string, deleteCards?: boolean) => {
    set({ error: null })
    try {
      await window.api.profiles.delete(profileId, deleteCards)
      const profiles = get().profiles.filter((p) => p.id !== profileId)
      const workspacesByProfileId = { ...get().workspacesByProfileId }
      delete workspacesByProfileId[profileId]
      const activeProfileId = get().activeProfileId === profileId ? null : get().activeProfileId
      set({
        profiles,
        workspacesByProfileId,
        activeProfileId,
        ...(activeProfileId === null
          ? { activeAppId: null, workspaces: [], channels: [], selectedTeamId: null }
          : {})
      })
    } catch (err) {
      set({ error: String(err) })
      throw err
    }
  },

  activateProfile: async (profileId, bounds) => {
    set({ error: null })
    try {
      await window.api.profiles.activate(profileId, bounds)
      set({
        activeProfileId: profileId,
        activeAppId: null,
        channels: [],
        selectedTeamId: null
      })
      await get().loadWorkspaces(profileId)
    } catch (err) {
      set({ error: String(err) })
      throw err
    }
  },

  ...createProfileAuthActions(set, get),
  ...createProfileWorkspaceActions(set, get)
}))
