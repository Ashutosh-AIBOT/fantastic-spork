/**
 * google-session-sync.ts
 *
 * Safely propagates Google authentication cookies from a profile's Electron
 * session partition into a card's dedicated session partition.
 *
 * Rule:  ONLY cookies belonging to Google identity/auth domains are copied.
 *        Slack, Teams, WhatsApp, and all other app cookies are NEVER touched.
 *
 * This allows cards to reuse the profile's Google sign-in for OAuth flows
 * (e.g. "Continue with Google" on slack.com) without leaking any app sessions
 * between cards.
 */

import { session as electronSession } from 'electron'
import { log } from '../logging'
import { partitionForProfile, partitionForCard } from './session-partition'
import type { AppId } from '../../shared/types'

/**
 * Domains that belong to Google identity / authentication.
 * Used for one-way profile → card cookie propagation.
 */
const GOOGLE_DOMAINS_RE =
  /(?:^|\.)(?:google\.com|google\.[a-z]{2,3}(?:\.[a-z]{2})?|accounts\.google\.com|googleusercontent\.com|gstatic\.com|youtube\.com|googleapis\.com)$/i

/**
 * Domains that must NEVER be copied across partitions.
 * Added as an explicit safeguard even though the whitelist above already
 * excludes them.
 */
const BLOCKED_DOMAINS_RE =
  /(?:^|\.)(?:slack\.com|slack-edge\.com|slackb\.com|microsoft\.com|microsoftonline\.com|live\.com|office\.com|office365\.com|teams\.microsoft\.com|whatsapp\.com|wa\.me|discord\.com|facebook\.com)$/i

/**
 * Returns true when `domain` belongs to a Google identity / auth service
 * and is safe to copy between partitions.
 */
export function isGoogleCookieDomain(domain: string): boolean {
  const host = domain.replace(/^\./, '').toLowerCase()
  if (BLOCKED_DOMAINS_RE.test(host)) return false
  return GOOGLE_DOMAINS_RE.test(host)
}

/**
 * Copies only Google-domain cookies from one partition into another partition.
 * Never overwrites Slack, Teams, WhatsApp, or other non-Google cookies.
 */
export async function syncGoogleCookiesBetween(
  srcPartition: string,
  dstPartition: string
): Promise<number> {
  if (!srcPartition || !dstPartition || srcPartition === dstPartition) return 0

  try {
    const srcSession = electronSession.fromPartition(srcPartition)
    const dstSession = electronSession.fromPartition(dstPartition)

    const allCookies = await srcSession.cookies.get({})
    const googleCookies = allCookies.filter((c) => isGoogleCookieDomain(c.domain ?? ''))

    if (googleCookies.length === 0) {
      log.debug('google-session-sync: no google cookies in source partition', {
        srcPartition,
        dstPartition
      })
      return 0
    }

    let synced = 0
    for (const cookie of googleCookies) {
      const domain = cookie.domain ?? ''
      const host = domain.replace(/^\./, '')
      const scheme = cookie.secure ? 'https' : 'http'
      const url = `${scheme}://${host}${cookie.path || '/'}`

      const baseDetails = {
        url,
        name: cookie.name,
        value: cookie.value,
        path: cookie.path || '/',
        secure: Boolean(cookie.secure),
        httpOnly: Boolean(cookie.httpOnly),
        expirationDate:
          !cookie.session && (cookie.expirationDate ?? 0) > 0 ? cookie.expirationDate : undefined,
        sameSite:
          (cookie.sameSite as 'no_restriction' | 'lax' | 'strict' | 'unspecified') ??
          'no_restriction'
      }

      try {
        await dstSession.cookies.set({
          ...baseDetails,
          domain: cookie.domain?.startsWith('.') ? cookie.domain : undefined
        })
        synced += 1
      } catch {
        try {
          await dstSession.cookies.set(baseDetails)
          synced += 1
        } catch (err) {
          log.warn('google-session-sync: skipped cookie', {
            name: cookie.name,
            domain: cookie.domain,
            err: String(err)
          })
        }
      }
    }

    await dstSession.cookies.flushStore()

    log.info('google-session-sync: google cookies synced between partitions', {
      srcPartition,
      dstPartition,
      total: googleCookies.length,
      synced
    })

    return synced
  } catch (err) {
    log.warn('google-session-sync: sync failed between partitions', {
      srcPartition,
      dstPartition,
      err: String(err)
    })
    return 0
  }
}

/**
 * Copies only Google-domain cookies from a profile partition into a card
 * partition. Never overwrites Slack, Teams, or WhatsApp cookies.
 *
 * Call this before activating a card's embed so that "Continue with Google"
 * flows inside the card already have an authenticated Google session.
 */
export async function syncGoogleSessionFromProfileToCard(
  profileId: string,
  projectId: string,
  appId: AppId = 'slack'
): Promise<number> {
  const dstPartition = partitionForCard(projectId, appId)
  const appPartition = partitionForProfile(profileId, appId)
  let count = await syncGoogleCookiesBetween(appPartition, dstPartition)
  if (count === 0 && appId !== 'slack') {
    const slackPartition = partitionForProfile(profileId, 'slack')
    count = await syncGoogleCookiesBetween(slackPartition, dstPartition)
  }
  return count
}

/**
 * Syncs Google identity cookies from a profile directly to any destination partition
 * (e.g. card web embed partition `persist:profile-<id>-link-<linkId>`).
 */
export async function syncGoogleSessionToPartition(
  profileId: string,
  dstPartition: string,
  appId: AppId = 'slack'
): Promise<number> {
  const srcPartition = partitionForProfile(profileId, appId)
  return syncGoogleCookiesBetween(srcPartition, dstPartition)
}

/**
 * Reverse sync: updates the profile partition from a card/embed partition
 * when Google authentication tokens refresh or OAuth finishes inside a tab/window.
 */
export async function syncGoogleSessionFromPartitionToProfile(
  srcPartition: string,
  profileId: string,
  appId: AppId = 'slack'
): Promise<number> {
  const dstPartition = partitionForProfile(profileId, appId)
  return syncGoogleCookiesBetween(srcPartition, dstPartition)
}

/**
 * Watches a partition for Google cookie modifications (e.g. successful OAuth login)
 * and triggers a callback to propagate the updated credentials.
 */
export function watchPartitionForGoogleAuthUpdates(
  partition: string,
  onChange: () => void
): () => void {
  try {
    const ses = electronSession?.fromPartition?.(partition)
    if (!ses?.cookies?.on) return () => {}

    let timer: NodeJS.Timeout | null = null
    const handler = (
      _event: unknown,
      cookie: { domain?: string },
      _cause: unknown,
      removed: boolean
    ): void => {
      if (!removed && isGoogleCookieDomain(cookie?.domain ?? '')) {
        if (timer) clearTimeout(timer)
        timer = setTimeout(() => {
          try {
            onChange()
          } catch (err) {
            log.warn('google-session-sync: watch callback error', {
              partition,
              err: String(err)
            })
          }
        }, 350)
      }
    }

    const emitter = ses.cookies as unknown as {
      on: (event: string, fn: (...args: unknown[]) => void) => void
      removeListener?: (event: string, fn: (...args: unknown[]) => void) => void
    }

    emitter.on('changed', handler as (...args: unknown[]) => void)
    return () => {
      if (timer) clearTimeout(timer)
      try {
        emitter.removeListener?.('changed', handler as (...args: unknown[]) => void)
      } catch {
        // ignore listener cleanup error
      }
    }
  } catch (err) {
    log.warn('google-session-sync: could not attach cookie watcher', {
      partition,
      err: String(err)
    })
    return () => {}
  }
}

/**
 * Propagates Google cookies from a profile to a list of card project IDs.
 * Used after a successful profile-level Google login to bring all existing
 * cards under that profile up to date.
 */
export async function syncGoogleSessionToProfileCards(
  profileId: string,
  cardProjectIds: string[],
  appId: AppId = 'slack'
): Promise<void> {
  if (cardProjectIds.length === 0) return

  const results = await Promise.allSettled(
    cardProjectIds.map((projectId) =>
      syncGoogleSessionFromProfileToCard(profileId, projectId, appId)
    )
  )

  const synced = results.filter((r) => r.status === 'fulfilled').length
  log.info('google-session-sync: batch sync complete', {
    profileId,
    total: cardProjectIds.length,
    synced
  })
}

/**
 * Comprehensive propagation: syncs Google identity cookies to all apps (slack, teams, whatsapp)
 * for each card project under the profile, plus AgentWork and any optional extra partitions.
 */
export async function syncGoogleSessionToAllProfilePartitions(
  profileId: string,
  cardProjectIds: string[],
  extraPartitions: string[] = []
): Promise<void> {
  const syncPromises: Promise<number>[] = []

  // Sync to all card project apps
  for (const projectId of cardProjectIds) {
    syncPromises.push(syncGoogleSessionFromProfileToCard(profileId, projectId, 'slack'))
    syncPromises.push(
      syncGoogleCookiesBetween(
        partitionForProfile(profileId, 'slack'),
        partitionForCard(projectId, 'teams')
      )
    )
    syncPromises.push(
      syncGoogleCookiesBetween(
        partitionForProfile(profileId, 'slack'),
        partitionForCard(projectId, 'whatsapp')
      )
    )
  }

  // Always sync to AgentWork partition
  syncPromises.push(
    syncGoogleSessionToPartition(profileId, `persist:profile-${profileId}-link-agentwork`)
  )

  // Sync to any extra partitions provided (e.g. active links/tabs)
  for (const part of extraPartitions) {
    if (part) {
      syncPromises.push(syncGoogleSessionToPartition(profileId, part))
    }
  }

  const results = await Promise.allSettled(syncPromises)
  const successCount = results.filter((r) => r.status === 'fulfilled').length
  log.info('google-session-sync: sync to all partitions completed', {
    profileId,
    totalTasks: syncPromises.length,
    successCount
  })
}
