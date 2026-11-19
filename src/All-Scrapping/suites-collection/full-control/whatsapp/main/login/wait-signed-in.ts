// Poll the WhatsApp embed until the chat shell is verified (QR scanned or session restored).
// Moved from main/profiles/whatsapp-login-flow.ts (waitForWhatsAppSignedIn); logic unchanged, the core's
// log and the WhatsApp Web address now come from the login context.
import type { WebContents } from 'electron'
import type { PlatformLoginContext } from '../../../../../../shared/platforms/platform-login'
import { VERIFY_WHATSAPP_SESSION_SCRIPT } from './session-scripts'

export type WhatsAppLoginResult = 'signed-in' | 'cancelled'

export async function waitForWhatsAppSignedIn(
  contents: WebContents,
  ctx: Pick<PlatformLoginContext, 'profileId' | 'homeUrl' | 'log'>,
  options: { timeoutMs?: number; signal?: { cancelled: boolean } } = {}
): Promise<WhatsAppLoginResult> {
  const timeoutMs = options.timeoutMs ?? 5 * 60 * 1000
  const started = Date.now()
  const partitionHint = ctx.profileId

  // Ensure we are on WhatsApp Web
  try {
    const url = contents.getURL()
    if (!/web\.whatsapp\.com/i.test(url)) {
      await contents.loadURL(ctx.homeUrl)
    }
  } catch (err) {
    ctx.log.warn('whatsapp load failed', { profileId: partitionHint, err: String(err) })
    return 'cancelled'
  }

  return await new Promise<WhatsAppLoginResult>((resolve) => {
    let settled = false
    let timer: ReturnType<typeof setInterval> | null = null

    const finish = (outcome: WhatsAppLoginResult): void => {
      if (settled) {
        return
      }
      settled = true
      if (timer) {
        clearInterval(timer)
      }
      resolve(outcome)
    }

    const tick = (): void => {
      if (settled || contents.isDestroyed()) {
        finish('cancelled')
        return
      }
      if (options.signal?.cancelled) {
        finish('cancelled')
        return
      }
      if (Date.now() - started > timeoutMs) {
        ctx.log.warn('whatsapp login timed out waiting for QR scan', { profileId: partitionHint })
        finish('cancelled')
        return
      }
      void contents
        .executeJavaScript(VERIFY_WHATSAPP_SESSION_SCRIPT, true)
        .then((ok) => {
          if (settled || contents.isDestroyed()) {
            return
          }
          if (ok === true) {
            ctx.log.info('whatsapp session verified', { profileId: partitionHint })
            finish('signed-in')
          }
        })
        .catch(() => {
          /* ignore transient eval errors while page loads */
        })
    }

    timer = setInterval(tick, 800)
    tick()
  })
}
