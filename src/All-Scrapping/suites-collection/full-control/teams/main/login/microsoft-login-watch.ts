// URL and page checks that decide when the Microsoft sign-in in the Teams embed has finished.
// Moved from main/profiles/teams-first-login-flow.ts; the logic is unchanged, the state lives in one object.
import type { WebContents } from 'electron'
import { isMicrosoftSignedOutUrl, isTeamsSignedInUrl } from '../../../../../../shared/microsoft-url'
import type { PlatformLoginContext } from '../../../../../../shared/platforms/platform-login'
import { VERIFY_TEAMS_SESSION_SCRIPT } from './verify-session-script'

export type TeamsLoginResult = 'signed-in' | 'cancelled'

export interface WatchState {
  settled: boolean
  successTimer: ReturnType<typeof setTimeout> | null
  pollTimer: ReturnType<typeof setInterval> | null
  sawMicrosoftLogin: boolean
  consecutiveOk: number
}

export function isMicrosoftLoginUrl(urlString: string): boolean {
  const host = (() => {
    try {
      return new URL(urlString).hostname.toLowerCase()
    } catch {
      return ''
    }
  })()
  return (
    host.includes('login.microsoftonline.com') ||
    host.includes('login.live.com') ||
    host.includes('login.microsoft.com') ||
    host.includes('account.live.com')
  )
}

export function safeHostname(urlString: string): string {
  try {
    return new URL(urlString).hostname
  } catch {
    return ''
  }
}

export function watchHandlers(
  contents: WebContents,
  ctx: PlatformLoginContext,
  state: WatchState,
  finish: (outcome: TeamsLoginResult) => void
): { verifyAndMaybeSucceed: () => void; handleUrl: (url: string) => void } {
  const { profileId, partition } = ctx

  const verifyAndMaybeSucceed = (): void => {
    if (contents.isDestroyed()) {
      return
    }
    const current = contents.getURL()
    if (!isTeamsSignedInUrl(current) || isMicrosoftSignedOutUrl(current)) {
      state.consecutiveOk = 0
      return
    }
    void contents
      .executeJavaScript(VERIFY_TEAMS_SESSION_SCRIPT, true)
      .then((ok) => {
        if (state.settled || contents.isDestroyed()) {
          return
        }
        if (ok !== true) {
          state.consecutiveOk = 0
          return
        }
        state.consecutiveOk += 1
        const need = state.sawMicrosoftLogin ? 2 : 3
        if (state.consecutiveOk < need) {
          return
        }
        ctx.log.info('teams microsoft sign-in verified', {
          profileId,
          partition,
          sawMicrosoftLogin: state.sawMicrosoftLogin,
          consecutiveOk: state.consecutiveOk,
          url: current.slice(0, 120)
        })
        finish('signed-in')
      })
      .catch(() => {
        state.consecutiveOk = 0
      })
  }

  const scheduleSuccessCheck = (url: string): void => {
    if (!isTeamsSignedInUrl(url) || isMicrosoftSignedOutUrl(url)) {
      state.consecutiveOk = 0
      return
    }
    if (state.successTimer) {
      clearTimeout(state.successTimer)
    }
    const delay = state.sawMicrosoftLogin ? 500 : 1200
    state.successTimer = setTimeout(() => {
      verifyAndMaybeSucceed()
    }, delay)
  }

  const handleUrl = (url: string): void => {
    if (isMicrosoftLoginUrl(url)) {
      state.sawMicrosoftLogin = true
      ctx.log.info('on microsoft identity page', { profileId, url: url.slice(0, 120) })
    }
    if (isMicrosoftSignedOutUrl(url)) {
      ctx.log.warn('teams login hit microsoft signed-out page', { profileId, url: url.slice(0, 120) })
      if (state.successTimer) {
        clearTimeout(state.successTimer)
        state.successTimer = null
      }
      return
    }
    scheduleSuccessCheck(url)
  }

  return { verifyAndMaybeSucceed, handleUrl }
}
