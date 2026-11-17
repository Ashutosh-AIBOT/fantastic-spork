// Pure Microsoft / Teams URL checks (no Electron). Used by the core embed code and by the Teams suite's login,
// so both read one copy. Moved verbatim from main/profiles/session-partition.ts, which re-exports them.

export function isMicrosoftIdentityHost(hostname: string): boolean {
  const host = hostname.toLowerCase()
  return (
    host === 'login.microsoftonline.com' ||
    host.endsWith('.microsoftonline.com') ||
    host === 'login.live.com' ||
    host.endsWith('.live.com') ||
    host === 'account.live.com' ||
    host === 'login.microsoft.com' ||
    host.endsWith('.microsoft.com') ||
    host.endsWith('.msauth.net') ||
    host.endsWith('.msftauth.net') ||
    host.endsWith('.office.com') ||
    host.endsWith('.office365.com') ||
    host.includes('teams.microsoft.com') ||
    host.includes('teams.live.com')
  )
}

export function isTeamsAppUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString)
    const host = url.hostname.toLowerCase()
    if (host.includes('login.microsoftonline.com')) {
      return false
    }
    return host.includes('teams.microsoft.com') || host.includes('teams.live.com')
  } catch {
    return false
  }
}

/** Microsoft logout / "you signed out" pages (not a valid Teams session). */
export function isMicrosoftSignedOutUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString)
    const host = url.hostname.toLowerCase()
    const path = url.pathname.toLowerCase()
    const full = urlString.toLowerCase()
    if (
      full.includes('oauth20_logout') ||
      full.includes('signedout') ||
      full.includes('signed-out') ||
      path.includes('/logout') ||
      path.includes('/signout')
    ) {
      return true
    }
    if (
      (host.includes('login.live.com') ||
        host.includes('account.live.com') ||
        host.includes('login.microsoftonline.com')) &&
      (path.includes('logout') || full.includes('wa=wsignoutcleanup'))
    ) {
      return true
    }
    return false
  } catch {
    return false
  }
}

/**
 * Real Teams app shell after Microsoft sign-in.
 * Excludes OAuth bounce (`/v2/authv2`) and logout pages — those must not count as success.
 */
export function isTeamsSignedInUrl(urlString: string): boolean {
  if (!isTeamsAppUrl(urlString) || isMicrosoftSignedOutUrl(urlString)) {
    return false
  }
  try {
    const path = new URL(urlString).pathname.toLowerCase()
    if (path.includes('/authv2') || path === '/go' || path.startsWith('/go/')) {
      return false
    }
    return true
  } catch {
    return false
  }
}
