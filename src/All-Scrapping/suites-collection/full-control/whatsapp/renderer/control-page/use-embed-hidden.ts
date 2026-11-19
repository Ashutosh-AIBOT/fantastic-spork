// Effect of the WhatsApp control page: hide the embedded WebContentsView while the modal is open so it does not cover the page.
import { useEffect } from 'react'

export function useEmbedHidden(open: boolean): void {
  // Suspend underlying WebContentsView when modal is open to prevent occlusion
  useEffect(() => {
    if (open) {
      void window.api?.profiles?.setEmbedVisible?.(false)
      return () => {
        void window.api?.profiles?.setEmbedVisible?.(true)
      }
    }
    return undefined
  }, [open])
}
