import React, { useState } from 'react'

export interface PagedRowsProps<T> {
  items: readonly T[]
  children?: (item: T) => React.ReactNode
  renderPage?: (rows: readonly T[]) => React.ReactNode
  pageSize?: number
  pageSizes?: readonly number[]
  /** Which page opens: the newest (a log) or the first (a list of cards). */
  from?: 'newest' | 'first'
  /** Optional server-paged total count + controlled page/size handlers. */
  total?: number
  page?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (size: number) => void
  wrapClassName?: string
}

/**
 * A long list shown a page at a time, newest page first (a log follows its newest entries): First / Previous / Next / Last
 * and optional 25/50/100 page-size switcher. Supports both client-sliced lists and controlled server-paged lists.
 */
export function PagedRows<T>({
  items,
  children,
  renderPage,
  pageSize = 100,
  pageSizes,
  from = 'newest',
  total,
  page: controlledPage,
  onPageChange,
  onPageSizeChange,
  wrapClassName
}: PagedRowsProps<T>): React.JSX.Element {
  const [at, setAt] = useState<number | null>(from === 'first' ? 1 : null)
  const [localSize, setLocalSize] = useState<number>(pageSize)
  const activeSize = onPageSizeChange ? pageSize : localSize
  const totalCount = total ?? items.length
  const pages = Math.max(1, Math.ceil(totalCount / activeSize))
  const page = controlledPage !== undefined ? Math.min(Math.max(1, controlledPage), pages) : at === null ? pages : Math.min(at, pages)
  const setPage = (next: number | null): void => {
    const resolved = next === null ? pages : Math.min(Math.max(1, next), pages)
    if (onPageChange) onPageChange(resolved)
    else setAt(next)
  }
  const rows = total !== undefined ? items : items.slice((page - 1) * activeSize, page * activeSize)
  const showSizeSelect = Boolean(pageSizes?.length) && (pages > 1 || totalCount > Math.min(...(pageSizes ?? [activeSize])))
  const rendered = renderPage ? renderPage(rows) : rows.map((item, i) => <React.Fragment key={i}>{children?.(item)}</React.Fragment>)

  return (
    <>
      {pages > 1 || showSizeSelect ? (
        <nav aria-label="Pages" data-testid="paged-rows-nav" className="pager pager-bar">
          {from === 'first' && pages > 1 ? (
            <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(1)}>First</button>
          ) : null}
          <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            {from === 'first' ? '← Previous' : '← Older'}
          </button>
          <span data-testid="paged-rows-page">
            Page {page} of {pages} · {totalCount} {from === 'first' ? 'items' : 'entries'}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page >= pages}
            onClick={() => setPage(page + 1 >= pages && from !== 'first' && !onPageChange ? null : page + 1)}
          >
            {from === 'first' ? 'Next →' : 'Newer →'}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page >= pages}
            onClick={() => setPage(from === 'first' || onPageChange ? pages : null)}
          >
            {from === 'first' ? 'Last' : 'Newest'}
          </button>
          {showSizeSelect && pageSizes ? (
            <>
              <span className="spacer" />
              <select
                aria-label="Rows per page"
                data-testid="paged-rows-size"
                className="select select-sm"
                value={activeSize}
                onChange={(e) => {
                  const nextSize = Number(e.target.value)
                  if (onPageSizeChange) onPageSizeChange(nextSize)
                  else {
                    setLocalSize(nextSize)
                    setAt(from === 'first' ? 1 : null)
                  }
                }}
                style={{ width: 'auto' }}
              >
                {pageSizes.map((s) => (
                  <option key={s} value={s}>{s} / page</option>
                ))}
              </select>
            </>
          ) : null}
        </nav>
      ) : null}
      {wrapClassName ? <div className={wrapClassName}>{rendered}</div> : rendered}
    </>
  )
}
