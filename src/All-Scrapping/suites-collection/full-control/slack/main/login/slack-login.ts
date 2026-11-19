// How a profile signs in to Slack: Google first, then Slack SSO in the SAME docked real Chrome profile,
// then the cookies are imported and the right-pane embed shows Slack. The core login shell
// (main/ipc/profiles.ipc.ts runAppLogin) does the guard, Google step, statuses and notifications.
import type { PlatformLogin } from '../../../../../../shared/platforms/platform-login'

export const SLACK_LOGIN: PlatformLogin = {
  busyStatus: 'signing-in-slack',
  stuckStatuses: ['signing-in-google', 'signing-in-slack'],
  googleFirst: true,
  announceProfile: true,
  progress: 'Waiting for Slack sign-in…',
  card: { via: 'chrome', progress: 'Waiting for Slack sign-in for card…' },
  async authenticate(ctx) {
    const outcome = await ctx.chromeLogin()
    if (outcome !== 'signed-in') return outcome

    // Slack SSO in Chrome means Google is signed in too.
    await ctx.markGoogleSignedIn()
    const win = ctx.requireWindow()
    const rect = ctx.viewRect(win)

    // Match product flow: Slack auth in Chrome → then embed in Electron right pane (unless card embed is active).
    ctx.closeChromeOverlay()
    if (!ctx.isCardEmbedActive()) {
      ctx.showEmbed(win, rect)
    }
    ctx.sampleTheme()
    return 'signed-in'
  }
}
