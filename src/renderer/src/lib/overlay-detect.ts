/**
 * Is an overlay (modal, drawer, backdrop) open on top of the app? The native Slack/Teams/WhatsApp/web
 * page is an OS-level surface that paints ABOVE all DOM, so while an overlay is open the app must hide it.
 *
 * Deliberately conservative: a false "open" would hide the page for good, so only these count:
 *  - an element marked `data-embed-block` (new code can mark itself),
 *  - `role="dialog"` / `aria-modal="true"` / `.modal-overlay` / `.modal-backdrop`, when actually shown and large,
 *  - a fixed-position element covering (almost) the whole window (a backdrop).
 *  - an open top-bar menu or dropdown (`.cosmic-navbar-dropdown-menu`, `.cosmic-profile-popover`, `.cosmic-colon-popover`): small by design, but it opens down over the page and would be hidden behind it.
 * Anything marked `data-embed-ignore` (or inside such an element) never counts.
 */
export interface OverlayEnv {
  innerWidth: number
  innerHeight: number
}

const EXPLICIT =
  '[data-embed-block],[role="dialog"],[aria-modal="true"],.modal-overlay,.modal-backdrop'
/** The top bar's dropdowns and menus. */
const MENU = '.cosmic-navbar-dropdown-menu,.cosmic-profile-popover,.cosmic-colon-popover'
const FIXED = '[style*="position: fixed"],[style*="position:fixed"]'

/** Minimum share of the window an explicit overlay must cover (drawers ~25%+, toasts well below). */
const MIN_EXPLICIT_AREA = 0.2
/** A fixed element must cover this share of BOTH width and height to count as a backdrop. */
const MIN_BACKDROP_SPAN = 0.9

function shown(el: Element, view: Window): boolean {
  const cs = view.getComputedStyle(el)
  return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0'
}

export function hasBlockingOverlay(doc: Document, env: OverlayEnv = doc.defaultView as Window): boolean {
  const view = doc.defaultView
  if (!view || env.innerWidth <= 0 || env.innerHeight <= 0) return false
  const windowArea = env.innerWidth * env.innerHeight
  const nodes = doc.querySelectorAll(`${EXPLICIT},${FIXED},${MENU}`)
  for (const el of Array.from(nodes)) {
    if (el.closest('[data-embed-ignore]')) continue
    if (!shown(el, view)) continue
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) continue
    if (el.matches('[data-embed-block]') || el.matches(MENU)) return true
    if (el.matches(EXPLICIT) && (r.width * r.height) / windowArea >= MIN_EXPLICIT_AREA) return true
    if (r.width / env.innerWidth >= MIN_BACKDROP_SPAN && r.height / env.innerHeight >= MIN_BACKDROP_SPAN) return true
  }
  return false
}
