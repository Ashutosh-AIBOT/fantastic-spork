import { AppId, AppSessionStatus, ViewportBounds } from '../../../shared/types'
import { platformCaps } from '../../../shared/suites'
import { ProfileStoreGet, ProfileStoreSet, replaceProfile } from './profile-store-types'

export function createProfileAuthActions(set: ProfileStoreSet, get: ProfileStoreGet) {
  return {
    selectApp: async (profileId: string, appId: AppId, bounds: ViewportBounds) => {
      set({ error: null })
      try {
        const profile = get().profiles.find((p) => p.id === profileId)
        if (!profile) {
          throw new Error('Profile not found')
        }

        if (
          get().activeProfileId === profileId &&
          get().activeAppId === appId &&
          profile.apps[appId].sessionStatus === 'signed-in'
        ) {
          await window.api.profiles.updateBounds(bounds)
          return
        }

        if (profile.apps[appId].sessionStatus !== 'signed-in') {
          if (platformCaps(appId).embedLogin) {
            set({
              activeProfileId: profileId,
              activeAppId: appId,
              channels: [],
              selectedTeamId: null,
              workspaces: []
            })
          }
          await get().startAppLogin(profileId, appId, bounds)
        }
        const refreshed = get().profiles.find((p) => p.id === profileId)
        if (refreshed?.apps[appId].sessionStatus !== 'signed-in') {
          if (platformCaps(appId).embedLogin) {
            // Keep WhatsApp QR / Microsoft sign-in visible even if not linked yet.
            try {
              await window.api.profiles.activateApp(profileId, appId, bounds)
            } catch {
              /* ignore */
            }
            set({
              activeProfileId: profileId,
              activeAppId: appId,
              channels: [],
              selectedTeamId: null,
              workspaces: []
            })
          }
          return
        }
        await window.api.profiles.activateApp(profileId, appId, bounds)
        set({
          activeProfileId: profileId,
          activeAppId: appId,
          channels: [],
          selectedTeamId: null
        })
        if (platformCaps(appId).workspaceApi) {
          await get().loadWorkspaces(profileId)
        } else {
          set({ workspaces: [] })
        }
      } catch (err) {
        set({ error: String(err) })
        throw err
      }
    },

    startFirstLogin: async (profileId: string, bounds?: ViewportBounds) => {
      set({ error: null })
      try {
        const updated = await window.api.profiles.startFirstLogin(profileId, bounds)
        set({ profiles: replaceProfile(get().profiles, updated) })
        return updated
      } catch (err) {
        set({ error: String(err) })
        throw err
      }
    },

    startGoogleAuth: async (profileId: string, bounds?: ViewportBounds, reauth?: boolean) => {
      set({ error: null })
      try {
        // Optimistic: clear any premature ✓ while Chrome auth is open.
        const current = get().profiles.find((p) => p.id === profileId)
        if (current) {
          set({
            profiles: replaceProfile(get().profiles, {
              ...current,
              googleAuthStatus: 'signing-in'
            })
          })
        }
        const updated = await window.api.profiles.startGoogleAuth(profileId, bounds, reauth)
        set({ profiles: replaceProfile(get().profiles, updated) })
      } catch (err) {
        set({ error: String(err) })
        throw err
      }
    },

    startAppLogin: async (profileId: string, appId: AppId, bounds?: ViewportBounds) => {
      set({ error: null })
      try {
        // Optimistic busy state so ✓ never sticks during in-flight auth.
        const current = get().profiles.find((p) => p.id === profileId)
        if (current) {
          const caps = platformCaps(appId)
          const busyStatus: AppSessionStatus =
            caps.loginKind === 'google-sso' ? 'signing-in-slack' : caps.embedLogin ? 'signing-in' : current.apps[appId].sessionStatus
          set({
            profiles: replaceProfile(get().profiles, {
              ...current,
              apps: {
                ...current.apps,
                [appId]: { ...current.apps[appId], sessionStatus: busyStatus }
              }
            }),
            ...(platformCaps(appId).embedLogin
              ? {
                  activeProfileId: profileId,
                  activeAppId: appId,
                  channels: [],
                  selectedTeamId: null,
                  workspaces: []
                }
              : {})
          })
        } else if (platformCaps(appId).loginKind === 'qr') {
          set({
            activeProfileId: profileId,
            activeAppId: appId,
            channels: [],
            selectedTeamId: null,
            workspaces: []
          })
        }
        const updated = await window.api.profiles.startAppLogin(profileId, appId, bounds)
        set({ profiles: replaceProfile(get().profiles, updated) })
        // Keep WhatsApp Web visible after QR wait ends (signed-in or still pending).
        if (platformCaps(appId).loginKind === 'qr' && get().activeProfileId === profileId) {
          set({ activeAppId: appId })
        }
      } catch (err) {
        set({ error: String(err) })
        throw err
      }
    }
  }
}
