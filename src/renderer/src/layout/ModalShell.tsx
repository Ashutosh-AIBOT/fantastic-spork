import React, { useEffect } from 'react'

/**
 * One modal shell for app pages (suite controls, project settings, ...): fixed sensible size, app colours,
 * labelled dialog (the overlay watcher hides the native page for it), Esc / backdrop / button close. Every
 * close path tells the embedded page to re-measure.
 */
export function ModalShell({
  title,
  icon,
  subtitle,
  label,
  wide,
  bare,
  onClose,
  children
}: {
  title: string
  icon?: string
  subtitle?: string
  label?: string
  /** Nearly the whole window, for pages with lists or cards. */
  wide?: boolean
  /** No title bar: the page draws its own header (and its own Close). */
  bare?: boolean
  onClose: () => void
  children: React.ReactNode
}): React.JSX.Element {
  const dismiss = (): void => {
    onClose()
    window.dispatchEvent(new CustomEvent('layout-bounds-change'))
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose])

  return (
    <div className="suite-modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && dismiss()}>
      <div className={`suite-modal${wide ? ' is-wide' : ''}`} role="dialog" aria-modal="true" aria-label={label ?? title}>
        {!bare && <header className="suite-modal-head">
          {icon && <span className="suite-modal-icon" aria-hidden="true">{icon}</span>}
          <h2>{title}</h2>
          {subtitle && <span className="suite-modal-project">{subtitle}</span>}
          <button type="button" className="suite-modal-close" aria-label="Close" onClick={dismiss}>
            ✕
          </button>
        </header>}
        <div className="suite-modal-body">{children}</div>
      </div>
    </div>
  )
}
