// How a profile signs in to Teams: Microsoft sign-in inside the right-pane embed. The core login shell
// (main/ipc/profiles.ipc.ts runAppLogin) does the guard, statuses and notifications around `authenticate`.
import type { WebContents } from 'electron'
import type { PlatformLogin } from '../../../../../../shared/platforms/platform-login'
import { runMicrosoftLogin } from './microsoft-login'

export const TEAMS_LOGIN: PlatformLogin = {
  busyStatus: 'signing-in',
  // Stuck mid-login from a previous attempt: reset so a fresh window can open.
  stuckStatuses: ['signing-in'],
  googleFirst: false,
  announceProfile: true,
  card: { via: 'embed', progress: 'Loading Microsoft Teams for card…' },
  async authenticate(ctx) {
    const win = ctx.requireWindow(true)
    ctx.closeChromeOverlay()
    const rect = ctx.viewRect(win)
    ctx.showEmbed(win, rect)
    const contents = ctx.embedPage() as WebContents | null
    if (!contents) {
      throw new Error('Teams embed is not available')
    }

    const outcome = await runMicrosoftLogin(contents, ctx)
    if (outcome !== 'signed-in') return outcome

    // Stay on signing-in until embed is ready — avoid ✓ while shell is still loading.
    ctx.notifyStatus('signing-in')
    await ctx.waitAppLoaded()
    const live = ctx.liveWindow()
    if (live) ctx.showEmbed(live, rect)
    // Brief settle so the tick appears only after the embed has attached.
    await new Promise((r) => setTimeout(r, 400))
    return 'signed-in'
  }
}
