// What a platform can do, read from its suite manifest. Core code asks these questions instead of
// asking "which platform is it". Pure data, no Electron. Unknown ids get the defaults below.
import { suiteRegistry } from './app-registry'
import { SLACK_CLIENT_URL } from '../slack-url'
import type { SuiteLoginKind } from './types'

export interface PlatformCaps {
  /** A suite owns this platform id. */
  known: boolean
  hasWorkspaces: boolean
  /** Workspaces and channels can be listed through an API. */
  workspaceApi: boolean
  loginKind: SuiteLoginKind | undefined
  /** Sign-in happens inside the embed before the link completes (QR, Microsoft). */
  embedLogin: boolean
  homeUrl: string
  background: string
}

export const DEFAULT_HOME_URL = SLACK_CLIENT_URL
export const DEFAULT_BACKGROUND = '#0C0D11'

export function platformCaps(id: string): PlatformCaps {
  const m = suiteRegistry.list().find((s) => s.platformId === id)
  const loginKind = m?.loginKind
  return {
    known: m !== undefined,
    hasWorkspaces: m?.hasWorkspaces ?? false,
    workspaceApi: m?.workspaceApi ?? false,
    loginKind,
    embedLogin: loginKind === 'microsoft' || loginKind === 'qr',
    homeUrl: m?.homeUrl ?? DEFAULT_HOME_URL,
    background: m?.background ?? DEFAULT_BACKGROUND
  }
}
