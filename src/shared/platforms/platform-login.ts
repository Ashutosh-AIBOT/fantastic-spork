/**
 * platform-login.ts
 *
 * What a platform suite supplies so the core can sign a profile in to it, and what the core lends the
 * suite while it does. The core keeps the shell (in-flight guard, load the profile, optional Google
 * first, stuck-status reset, busy status, final status, notifications); the suite keeps only the steps
 * that differ per platform. No Electron here: the embed page and window are opaque to this file.
 */

import type { AppSessionStatus } from '../contracts/profiles'

export type LoginOutcome = 'signed-in' | 'cancelled' | 'failed'

export interface LoginRect {
  x: number
  y: number
  width: number
  height: number
}

/** The main window, as a handle the suite passes back to the context. */
export interface LoginWindow {
  readonly loginWindow: true
}

export interface LoginLog {
  info(message: string, meta?: Record<string, unknown>): void
  warn(message: string, meta?: Record<string, unknown>): void
}

/** Everything the core lends a platform login. Bound to one profile and one platform. */
export interface PlatformLoginContext {
  profileId: string
  /** The platform's home address from its manifest. */
  homeUrl: string
  /** The profile+platform session partition name (for logs). */
  partition: string
  log: LoginLog
  /** Tell the renderer this platform's status without writing it. */
  notifyStatus(status: AppSessionStatus): void
  /** Record Google as signed in; the shell then reports the profile with Google signed in. */
  markGoogleSignedIn(): Promise<void>
  /** The main window; throws 'Main window is not available' when missing (or destroyed, if asked). */
  requireWindow(alsoWhenDestroyed?: boolean): LoginWindow
  /** The main window when it exists and is not destroyed. */
  liveWindow(): LoginWindow | null
  /** `bounds`, or the default right-pane rect of that window. */
  viewRect(win: LoginWindow): LoginRect
  /** Close the stay-open Chrome overlay. */
  closeChromeOverlay(): void
  /** Make the embed visible and attach this platform's view at `rect`. */
  showEmbed(win: LoginWindow, rect: LoginRect): void
  /** A card's embed currently owns the right pane. */
  isCardEmbedActive(): boolean
  /** The platform's embed page (an Electron WebContents), or null. */
  embedPage(): unknown
  /** Apply the core's per-platform page tweaks to the embed page. */
  tweakPage(page: unknown): void
  /** Emit the platform's default theme. */
  emitDefaultTheme(): void
  /** Sample the page theme and emit it (fire and forget). */
  sampleTheme(): void
  /** Wait until the platform's app shell has loaded in the embed. */
  waitAppLoaded(): Promise<void>
  /** Sign in through the docked real Chrome (Google SSO apps). */
  chromeLogin(): Promise<LoginOutcome>
}

export interface PlatformLogin {
  /** Status written while the login runs, e.g. 'signing-in'. */
  busyStatus: AppSessionStatus
  /** Statuses left by an interrupted attempt; reset to 'not-signed-in' before starting. */
  stuckStatuses: readonly AppSessionStatus[]
  /** Google must be signed in first (the profile is then re-read). */
  googleFirst: boolean
  /** Also send the whole profile when announcing the busy status. */
  announceProfile: boolean
  /** Progress line shown before the login starts. */
  progress?: string
  /** Runs the platform part, between the busy status and the final status. */
  authenticate(ctx: PlatformLoginContext): Promise<LoginOutcome>
  /** Signing a card in: Chrome into the card partition, or the card embed on the home page. */
  card: { via: 'chrome' | 'embed'; progress: string }
}
