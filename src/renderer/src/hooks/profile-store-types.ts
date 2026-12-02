import {
  AppId,
  AppSessionStatus,
  Profile,
  SlackChannelSummary,
  SlackWorkspaceLink,
  ViewportBounds
} from '../../../shared/types'

export interface ProfileState {
  profiles: Profile[]
  activeProfileId: string | null
  activeAppId: AppId | null
  workspaces: SlackWorkspaceLink[]
  workspacesByProfileId: Record<string, SlackWorkspaceLink[]>
  channels: SlackChannelSummary[]
  selectedTeamId: string | null
  loading: boolean
  syncingProfileId: string | null
  error: string | null
  loadProfiles: () => Promise<void>
  createProfile: (displayName: string, companyId?: string) => Promise<Profile>
  deleteProfile: (profileId: string, deleteCards?: boolean) => Promise<void>
  deleteUnsignedDuplicates: () => Promise<void>
  clearStuckAuth: () => Promise<void>
  activateProfile: (profileId: string, bounds: ViewportBounds) => Promise<void>
  selectApp: (profileId: string, appId: AppId, bounds: ViewportBounds) => Promise<void>
  clearActiveApp: () => void
  startGoogleAuth: (profileId: string, bounds?: ViewportBounds, reauth?: boolean) => Promise<void>
  startFirstLogin: (profileId: string, bounds?: ViewportBounds) => Promise<Profile | undefined>
  startAppLogin: (profileId: string, appId: AppId, bounds?: ViewportBounds) => Promise<void>
  connectWorkspace: (profileId: string) => Promise<void>
  loadWorkspaces: (profileId: string) => Promise<void>
  /** Reads the Slack workspaces of the given profiles (all except the system's and Observers when none are given), a few at a time. */
  loadWorkspacesForAll: (only?: string[]) => Promise<void>
  loadChannels: (profileId: string, teamId: string) => Promise<void>
  syncWorkspaces: (profileId: string, appId: AppId, bounds: ViewportBounds) => Promise<void>
  pinFromAvailable: (profileId: string, appId: AppId, teamId: string) => Promise<void>
  unpinWorkspace: (profileId: string, appId: AppId, teamId: string) => Promise<void>
  openWorkspace: (
    profileId: string,
    appId: AppId,
    teamId: string,
    bounds: ViewportBounds
  ) => Promise<void>
  applyProfileUpdate: (profile: Profile) => void
  applySessionStatus: (profileId: string, appId: AppId, sessionStatus: AppSessionStatus) => void
  clearError: () => void
}

export type ProfileStoreSet = (partial: Partial<ProfileState>) => void
export type ProfileStoreGet = () => ProfileState

export function replaceProfile(profiles: Profile[], updated: Profile): Profile[] {
  return profiles.map((p) => (p.id === updated.id ? updated : p))
}
