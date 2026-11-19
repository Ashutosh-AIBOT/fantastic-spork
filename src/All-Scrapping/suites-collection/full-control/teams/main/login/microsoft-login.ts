// Teams sign-in via Microsoft identity (Azure AD / MSA) inside the Orbit embed: the right pane loads the
// Teams home page (which redirects to login.microsoftonline.com) and this waits until the app shell is
// verified. Moved from main/profiles/teams-first-login-flow.ts (runTeamsLoginForProfile), logic unchanged.
import type { WebContents } from 'electron'
import { isMicrosoftIdentityHost, isTeamsSignedInUrl } from '../../../../../../shared/microsoft-url'
import type { PlatformLoginContext } from '../../../../../../shared/platforms/platform-login'
import { isMicrosoftLoginUrl, safeHostname, watchHandlers, type TeamsLoginResult, type WatchState } from './microsoft-login-watch'

export async function runMicrosoftLogin(
  contents: WebContents,
  ctx: PlatformLoginContext
): Promise<TeamsLoginResult> {
  const { profileId, partition } = ctx
  if (contents.isDestroyed()) {
    return 'cancelled'
  }

  ctx.tweakPage(contents)

  const state: WatchState = { settled: false, successTimer: null, pollTimer: null, sawMicrosoftLogin: false, consecutiveOk: 0 }

  try {
    ctx.notifyStatus('signing-in')

    return await new Promise<TeamsLoginResult>((resolve) => {
      const finish = (outcome: TeamsLoginResult): void => {
        if (state.settled) {
          return
        }
        state.settled = true
        if (state.successTimer) {
          clearTimeout(state.successTimer)
          state.successTimer = null
        }
        if (state.pollTimer) {
          clearInterval(state.pollTimer)
          state.pollTimer = null
        }
        cleanup()
        resolve(outcome)
      }

      const { verifyAndMaybeSucceed, handleUrl } = watchHandlers(contents, ctx, state, finish)

      const onNavigate = (_event: Electron.Event, url: string): void => {
        handleUrl(url)
      }
      const onRedirect = (_event: Electron.Event, url: string): void => {
        handleUrl(url)
      }
      const onFinishLoad = (): void => {
        if (!contents.isDestroyed()) {
          handleUrl(contents.getURL())
        }
      }
      const onDestroyed = (): void => {
        ctx.log.info('teams microsoft login embed destroyed', {
          profileId,
          partition,
          outcome: state.settled ? 'already-finished' : 'cancelled',
          sawMicrosoftLogin: state.sawMicrosoftLogin
        })
        finish('cancelled')
      }

      const cleanup = (): void => {
        contents.removeListener('did-navigate', onNavigate)
        contents.removeListener('will-redirect', onRedirect)
        contents.removeListener('did-finish-load', onFinishLoad)
        contents.removeListener('destroyed', onDestroyed)
      }

      contents.on('did-navigate', onNavigate)
      contents.on('will-redirect', onRedirect)
      contents.on('did-finish-load', onFinishLoad)
      contents.on('destroyed', onDestroyed)

      state.pollTimer = setInterval(() => {
        if (state.settled || contents.isDestroyed()) {
          return
        }
        const url = contents.getURL()
        if (isMicrosoftLoginUrl(url)) {
          state.sawMicrosoftLogin = true
        }
        if (isTeamsSignedInUrl(url)) {
          verifyAndMaybeSucceed()
        }
      }, 600)

      const current = contents.getURL()
      const alreadyOnFlow =
        Boolean(current) &&
        current !== 'about:blank' &&
        (isTeamsSignedInUrl(current) ||
          isMicrosoftLoginUrl(current) ||
          isMicrosoftIdentityHost(safeHostname(current)))

      if (alreadyOnFlow) {
        handleUrl(current)
      } else {
        void contents.loadURL(ctx.homeUrl).catch((err) => {
          ctx.log.warn('teams home login entry failed', { profileId, err: String(err) })
          finish('cancelled')
        })
      }
    })
  } finally {
    if (state.successTimer) {
      clearTimeout(state.successTimer)
    }
    if (state.pollTimer) {
      clearInterval(state.pollTimer)
    }
  }
}
