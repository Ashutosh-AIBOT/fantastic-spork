// The check that the Teams page is really signed in (run in the page). Moved from main/profiles/teams-first-login-flow.ts.
// Used by the Teams login here and by the core card session check (through the suite door).

/**
 * Confirms Teams UI is authenticated.
 * Strict on purpose — weak `#app` / main-role matches fire on loading shells and caused early ✓.
 */
export const VERIFY_TEAMS_SESSION_SCRIPT = `(() => {
  try {
    const href = location.href || '';
    if (/login\\.microsoftonline\\.com|login\\.live\\.com|login\\.microsoft\\.com|account\\.live\\.com/i.test(href)) {
      return false;
    }
    if (/\\/authv2\\b/i.test(href)) return false;
    if (!/teams\\.(microsoft|live)\\.com/i.test(href)) return false;

    const text = (document.body && document.body.innerText) || '';
    if (/Classic Teams is no longer available/i.test(text)) return false;
    if (/You signed out of your account/i.test(text)) return false;
    if (/Sign in to (your account|Microsoft|Teams)/i.test(text) && /password|email|phone/i.test(text)) {
      return false;
    }
    if (/Pick an account|Choose an account|Stay signed in/i.test(text.slice(0, 900))) {
      return false;
    }

    const strongWork =
      document.querySelector('[data-tid="app-layout-area"], [data-tid="app-layout-root"], #app-bar-main') &&
      document.querySelector(
        '[data-tid="left-rail"], [aria-label="App bar"], [data-tid="app-bar-rail"], [data-tid="chat-list"], [data-tid="channel-list"]'
      );
    if (strongWork) return true;

    const personalChat =
      document.querySelector('[data-tid="chat-list"], [data-tid="chat-list-item"], [data-tid="simple-collab-rail"]') &&
      (/favorites|meeting chats|unmuted|unread|chat/i.test(text.slice(0, 1200)) ||
        Boolean(document.querySelector('[data-tid="me-control-avatar-trigger"]')));
    if (personalChat) return true;

    if (
      document.querySelector('[data-tid="me-control-avatar-trigger"]') &&
      /favorites/i.test(text) &&
      /(meeting chats|unmuted|unread|chat list)/i.test(text)
    ) {
      return true;
    }

    return false;
  } catch (_) {
    return false;
  }
})()`
