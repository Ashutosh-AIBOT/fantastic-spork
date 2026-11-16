import { useEffect } from 'react'
import { create } from 'zustand'
import { hasBlockingOverlay } from './overlay-detect'

/**
 * Is something open on top of the native page? Two sources feed one answer:
 *  - `open`: a top-bar dropdown (profile / card / look) reported by the top bar;
 *  - `overlayOpen`: ANY modal, drawer or backdrop found in the DOM (see overlay-detect.ts).
 * The native Slack/Teams/WhatsApp view is a separate OS-level surface that paints ABOVE DOM, so while
 * either is true the app must hide it (otherwise the rows under it cannot be clicked) and restore it after.
 */
export const useTopbarMenuStore = create<{
  open: boolean
  overlayOpen: boolean
  setOpen: (open: boolean) => void
  setOverlayOpen: (open: boolean) => void
}>((set) => ({
  open: false,
  overlayOpen: false,
  setOpen: (open) => set({ open }),
  setOverlayOpen: (overlayOpen) => set({ overlayOpen })
}))

const REASSERT_MS = 250

/**
 * Watches the DOM (once per window) and keeps `overlayOpen` current; one animation frame of debounce.
 * While an overlay is open it also re-asserts "hidden" (throttled): a call site that closes ITS modal
 * and shows the page again must not win over another overlay that is still open.
 */
export function watchDomOverlays(doc: Document = document): () => void {
  let frame = 0
  let lastAssert = 0
  const check = (): void => {
    frame = 0
    const open = hasBlockingOverlay(doc)
    useTopbarMenuStore.getState().setOverlayOpen(open)
    const now = Date.now()
    if (open && now - lastAssert >= REASSERT_MS) {
      lastAssert = now
      void (doc.defaultView as (Window & { api?: { profiles?: { setEmbedVisible?: (v: boolean) => unknown } } }) | null)?.api?.profiles?.setEmbedVisible?.(false)
    }
  }
  const schedule = (): void => {
    if (!frame) frame = (doc.defaultView ?? window).requestAnimationFrame(check)
  }
  const observer = new MutationObserver(schedule)
  observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden', 'aria-modal', 'role', 'data-embed-block'] })
  ;(doc.defaultView ?? window).addEventListener('resize', schedule)
  schedule()
  return () => {
    observer.disconnect()
    ;(doc.defaultView ?? window).removeEventListener('resize', schedule)
    if (frame) (doc.defaultView ?? window).cancelAnimationFrame(frame)
    useTopbarMenuStore.getState().setOverlayOpen(false)
  }
}

/** Called by the top bar with "any dropdown open"; also starts the DOM overlay watch for the whole app. */
export function useReportTopbarMenuOpen(open: boolean): void {
  useEffect(() => {
    useTopbarMenuStore.getState().setOpen(open)
    return () => useTopbarMenuStore.getState().setOpen(false)
  }, [open])
  useEffect(() => watchDomOverlays(), [])
}
