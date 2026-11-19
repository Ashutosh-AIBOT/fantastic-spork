// How a profile signs in to WhatsApp: scan the QR code in the right-pane embed. The core login shell
// (main/ipc/profiles.ipc.ts runAppLogin) does the guard, statuses and notifications around `authenticate`.
import type { WebContents } from 'electron'
import type { PlatformLogin } from '../../../../../../shared/platforms/platform-login'
import { waitForWhatsAppSignedIn } from './wait-signed-in'

export const WHATSAPP_LOGIN: PlatformLogin = {
  busyStatus: 'signing-in',
  stuckStatuses: ['signing-in'],
  googleFirst: false,
  // The busy status is announced alone (no whole-profile update), as before.
  announceProfile: false,
  card: { via: 'embed', progress: 'Loading WhatsApp for card…' },
  async authenticate(ctx) {
    const win = ctx.requireWindow()
    const rect = ctx.viewRect(win)
    // Force-show embed: renderer may still have embedHidden=true from empty state.
    ctx.closeChromeOverlay()
    ctx.showEmbed(win, rect)
    ctx.emitDefaultTheme()

    const contents = ctx.embedPage() as WebContents | null
    if (!contents) {
      throw new Error('WhatsApp view failed to create')
    }
    return waitForWhatsAppSignedIn(contents, ctx)
  }
}
