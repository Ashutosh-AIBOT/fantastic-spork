import { session as electronSession } from 'electron'
import { log } from '../logging'
import { DEFAULT_APP_ID } from '../../shared/types'
import { isGoogleCookieDomain } from './google-session-sync'
import { partitionForProfile } from './session-partition'

/**
 * Website tabs (AgentWork, ChatGPT, Claude and other links) use their own session `persist:profile-<id>-link-<linkId>`.
 * Google ties a sign-in to the browser that made it, so cookies copied from the profile's session into such a tab are
 * rejected ("We've detected a problem with your cookie settings", accounts.google.com/CookieMismatch). A link tab
 * therefore signs in with Google on its own, inside the tab, and never receives or hands back copied Google cookies.
 */
export const isLinkPartition = (partition: string): boolean => /-link-/.test(partition)

type Jar = Awaited<ReturnType<Electron.Session['cookies']['get']>>

const keyOf = (c: Jar[number]): string => `${c.name}|${c.domain ?? ''}|${c.path ?? '/'}`

/**
 * Undoes an earlier copy: removes from a link tab's session only the Google cookies that are identical (same name,
 * domain, path and value) to the profile's. A sign-in made in the tab itself has different values and is left alone,
 * and nothing outside the link tab's session is touched. Safe to call every time the tab opens.
 */
export async function removeSeededGoogleCookies(profileId: string, linkPartition: string): Promise<number> {
  if (!profileId || !isLinkPartition(linkPartition)) return 0
  try {
    const profile = electronSession.fromPartition(partitionForProfile(profileId, DEFAULT_APP_ID))
    const link = electronSession.fromPartition(linkPartition)
    const copied = new Map<string, string>()
    for (const c of await profile.cookies.get({})) if (isGoogleCookieDomain(c.domain ?? '')) copied.set(keyOf(c), c.value)
    let removed = 0
    for (const c of await link.cookies.get({})) {
      if (!isGoogleCookieDomain(c.domain ?? '') || copied.get(keyOf(c)) !== c.value) continue
      const host = (c.domain ?? '').replace(/^\./, '')
      await link.cookies.remove(`${c.secure ? 'https' : 'http'}://${host}${c.path || '/'}`, c.name)
      removed += 1
    }
    if (removed > 0) log.info('google-link-cookies: removed copied google cookies from a link tab session', { linkPartition, removed })
    return removed
  } catch (err) {
    log.warn('google-link-cookies: cleanup failed', { linkPartition, err: String(err) })
    return 0
  }
}
