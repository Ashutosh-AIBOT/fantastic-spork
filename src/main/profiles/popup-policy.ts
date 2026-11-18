import type { BrowserWindowConstructorOptions, HandlerDetails, WebContents } from 'electron'

/** Hosts whose pop-ups are Google sign-in windows ("Continue with Google"): they need a real window so the page that opened them gets the answer back. */
const GOOGLE_SIGN_IN_HOST = /^(accounts\.google\.com|accounts\.youtube\.com)$/i

export function isGoogleSignInPopup(url: string): boolean {
  try { return GOOGLE_SIGN_IN_HOST.test(new URL(url).hostname) } catch { return false }
}

/**
 * Pop-up rule for a website tab: a Google sign-in pop-up opens as a small window in the tab's own session (it keeps the link to the opener);
 * any other pop-up opens in the tab itself. Nothing is copied between sessions.
 */
export function websiteTabPopupHandler(wc: WebContents): (d: HandlerDetails) => { action: 'allow'; overrideBrowserWindowOptions: BrowserWindowConstructorOptions } | { action: 'deny' } {
  return ({ url }) => {
    if (isGoogleSignInPopup(url)) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 520, height: 680, autoHideMenuBar: true, title: 'Sign in with Google' } }
    }
    void wc.loadURL(url)
    return { action: 'deny' }
  }
}
