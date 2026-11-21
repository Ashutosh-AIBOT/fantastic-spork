import { nextPaint, viewportBounds } from '../layout/AppGeometry'
import { useProfileStore } from '../hooks/useProfiles'

/**
 * Signs a profile in to Google again (from the Profiles Hub). `close` closes the hub first so the sign-in page can show in the main area.
 * The profile is never deleted by a failed try. When the sign-in works, main shares the new Google session to every card of the profile and its other sessions.
 * Returns whether the profile ends signed in.
 */
export async function reverifyProfile(profileId: string, close: () => void): Promise<boolean> {
  close()
  await nextPaint()
  const store = useProfileStore.getState()
  try {
    await store.activateProfile(profileId, viewportBounds())
    await nextPaint()
    await new Promise((r) => setTimeout(r, 50))
    await store.startGoogleAuth(profileId, viewportBounds(), true)
  } catch { /* the store keeps the error; the profile stays as it was */ }
  await useProfileStore.getState().loadProfiles()
  return useProfileStore.getState().profiles.find((p) => p.id === profileId)?.googleAuthStatus === 'signed-in'
}
