import React, { useState } from 'react'

/**
 * A long list shown a page at a time, newest page first (a log follows its newest entries): Previous / Next / Newest under it. Rows are drawn by `children`, one call for each item of the page,
 * so only `pageSize` rows are ever in the page (a thousand log lines no longer make a thousand elements).
 */
export function PagedRows<T>({ items, children, pageSize = 100, from = 'newest' }: { items: readonly T[]; children: (item: T) => React.ReactNode; pageSize?: number; /** Which page opens: the newest (a log) or the first (a list of cards). */ from?: 'newest' | 'first' }): React.JSX.Element {
  const [at, setAt] = useState<number | null>(from === 'first' ? 1 : null) // null: the newest page, which moves on as new items arrive
  const pages = Math.max(1, Math.ceil(items.length / pageSize)); const page = at === null ? pages : Math.min(at, pages)
  const rows = items.slice((page - 1) * pageSize, page * pageSize)
  return (
    <>
      {pages > 1 ? (
        <nav aria-label="Pages" data-testid="paged-rows-nav" style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '6px 12px', fontSize: 12, position: 'sticky', top: 0, background: 'rgba(15,23,42,0.92)', zIndex: 1 }}>
          <button type="button" disabled={page <= 1} onClick={() => setAt(page - 1)}>{from === 'first' ? '← Previous' : '← Older'}</button>
          <span data-testid="paged-rows-page">Page {page} of {pages} · {items.length} {from === 'first' ? 'items' : 'entries'}</span>
          <button type="button" disabled={page >= pages} onClick={() => setAt(page + 1 >= pages && from !== 'first' ? null : page + 1)}>{from === 'first' ? 'Next →' : 'Newer →'}</button>
          <button type="button" disabled={page >= pages} onClick={() => setAt(from === 'first' ? pages : null)}>{from === 'first' ? 'Last' : 'Newest'}</button>
        </nav>
      ) : null}
      {rows.map((item, i) => <React.Fragment key={i}>{children(item)}</React.Fragment>)}
    </>
  )
}
