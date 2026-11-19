// Checks run in the WhatsApp Web page. Moved from main/profiles/whatsapp-login-flow.ts, unchanged.
// Used by the WhatsApp login here and by the core card session check (through the suite door).

/**
 * True when WhatsApp Web chat shell is loaded (QR already scanned / session restored).
 */
export const VERIFY_WHATSAPP_SESSION_SCRIPT = `(() => {
  try {
    const href = location.href || '';
    if (!/web\\.whatsapp\\.com/i.test(href)) return false;

    // Still on QR / intro landing
    if (document.querySelector('canvas[aria-label*="Scan"], div[data-ref] canvas, [data-testid="qrcode"]')) {
      const pane = document.querySelector('#app, .landing-wrapper, [data-testid="intro-md-beta-logo-dark"], [data-testid="intro-md-beta-logo-light"]');
      // QR visible → not signed in yet
      if (document.querySelector('[data-testid="qrcode"], canvas')) {
        const chat = document.querySelector('#pane-side, [data-testid="chat-list"], [aria-label="Chat list"]');
        if (!chat) return false;
      }
    }

    if (document.querySelector('#pane-side, [data-testid="chat-list"], [aria-label="Chat list"]')) {
      return true;
    }
    if (document.querySelector('[data-testid="default-user-drawer"], [data-testid="menu-bar-menu"]')) {
      return true;
    }
    // Side panel with conversations
    if (document.querySelector('div[role="grid"][aria-label*="Chat"], div[aria-label="Chat list"]')) {
      return true;
    }
    return false;
  } catch (_) {
    return false;
  }
})()`
