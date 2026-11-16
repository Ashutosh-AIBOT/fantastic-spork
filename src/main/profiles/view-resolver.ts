import type { WebContentsView } from 'electron'
import type { AppId } from '../../shared/types'

export function cardViewKey(projectId: string, appId: AppId): string {
  return `card:${projectId}:${appId}`
}

export function viewKey(profileId: string, appId: AppId): string {
  return `${profileId}:${appId}`
}

export function isLoadedForApp(v: WebContentsView | null | undefined, appId: AppId): boolean {
  if (!v || v.webContents.isDestroyed()) return false
  try {
    const url = v.webContents.getURL() || ''
    if (!url || url === 'about:blank') return false
    if (appId === 'teams') {
      return (
        url.includes('teams.live.com') ||
        url.includes('teams.microsoft.com') ||
        url.includes('teams.cloud.microsoft')
      )
    }
    if (appId === 'whatsapp') {
      return url.includes('web.whatsapp.com')
    }
    if (appId === 'slack') {
      return url.includes('slack.com')
    }
    return true
  } catch {
    return false
  }
}

function viewKeyMatchesApp(key: string, appId: AppId): boolean {
  return key.endsWith(`:${appId}`)
}

/**
 * Finds the live view for an app. When a project (card) or profile is given the result is STRICT:
 * only that card's or profile's own view (exact key match) can be returned, never a neighbour's.
 * Only a call with no scope at all may fall back to "any view for this app" (legacy, unscoped use).
 */
export function resolveViewForApp(
  views: Map<string, WebContentsView>,
  cardEmbedKey: string | null,
  appId: AppId,
  projectId?: string,
  profileId?: string
): WebContentsView | null {
  const live = (v: WebContentsView | null | undefined): v is WebContentsView =>
    Boolean(v && !v.webContents.isDestroyed())
  const scoped = Boolean(projectId || profileId)

  // 1. The currently embedded card view, when it is exactly this project's (or any, if unscoped)
  if (cardEmbedKey) {
    const embed = views.get(cardEmbedKey)
    const owned = projectId
      ? cardEmbedKey === cardViewKey(projectId, appId)
      : !scoped && viewKeyMatchesApp(cardEmbedKey, appId)
    if (live(embed) && owned && isLoadedForApp(embed, appId)) return embed
  }

  const cardView = projectId ? views.get(cardViewKey(projectId, appId)) : undefined
  const profileView = profileId ? views.get(viewKey(profileId, appId)) : undefined

  // 2-3. This project's card view, then this profile's view, when loaded
  if (live(cardView) && isLoadedForApp(cardView, appId)) return cardView
  if (live(profileView) && isLoadedForApp(profileView, appId)) return profileView

  // 4. Unscoped only: any loaded view for this app
  if (!scoped) {
    for (const [key, view] of views.entries()) {
      if (viewKeyMatchesApp(key, appId) && live(view) && isLoadedForApp(view, appId)) return view
    }
  }

  // 5. Not loaded yet: this project's card view, then this profile's view
  if (live(cardView)) return cardView
  if (live(profileView)) return profileView

  // 6. Unscoped only: any view for this app
  if (!scoped) {
    for (const [key, view] of views.entries()) {
      if (viewKeyMatchesApp(key, appId) && live(view)) return view
    }
  }
  return null
}
