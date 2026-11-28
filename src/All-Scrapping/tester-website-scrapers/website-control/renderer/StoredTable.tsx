import React, { useState } from 'react'
import { FIRST, useStoredPage, type PageQuery } from './use-stored-page'

const when = (iso: string | null): string => { const t = iso ? Date.parse(iso) : NaN; return Number.isNaN(t) ? '' : new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }

/**
 * Everything stored for these websites, a page at a time: search, group (tag), day, page size, Previous / Next.
 * It asks the storage for one page, never for everything, so it stays fast when the data grows.
 */
export function StoredTable({ siteIds, version, names, title = 'All stored data' }: { siteIds: readonly string[]; version?: unknown; names?: Record<string, string>; title?: string }): React.JSX.Element {
  const [q, setQ] = useState<PageQuery>(FIRST); const { page, loading, error } = useStoredPage(siteIds, version, q)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const set = (p: Partial<PageQuery>): void => setQ((v) => ({ ...v, page: 1, ...p }))
  return (
    <section data-testid="stored-table" style={{ marginTop: 18 }}>
      <h4 style={{ margin: '0 0 8px' }}>🗄️ {title} <small style={{ opacity: 0.6 }} data-testid="stored-count">({page?.total ?? 0})</small></h4>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <input aria-label="Search stored data" placeholder="Search titles & descriptions" value={q.q} onChange={(e) => set({ q: e.target.value })} style={{ flex: '1 1 160px', minWidth: 0 }} />
        <select aria-label="Group" value={q.tag} onChange={(e) => set({ tag: e.target.value })}><option value="">All groups</option>{(page?.tags ?? []).map((t) => <option key={t} value={t}>{t}</option>)}</select>
        <input aria-label="Day" type="date" value={q.day} onChange={(e) => set({ day: e.target.value })} title="Empty = every day kept" />
        <select aria-label="Per page" value={q.pageSize} onChange={(e) => set({ pageSize: Number(e.target.value) })}>{[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n} per page</option>)}</select>
      </div>
      {error ? <p className="nk-empty" role="alert">{error}</p> : null}
      {page && page.items.length === 0 && !loading ? <p className="nk-empty">{page.total === 0 && !q.q && !q.tag && !q.day ? 'Nothing stored yet.' : 'Nothing matches.'}</p> : (
        <ul aria-busy={loading} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>{(page?.items ?? []).map((i) => {
          const key = `${i.siteId}-${i.url}`; const open = openKey === key
          return (
            <li key={key} data-testid="stored-row" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', columnGap: 12, alignItems: 'baseline', padding: '8px 12px', borderRadius: 10, background: 'var(--surface-2)', minWidth: 0 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', minWidth: 0, flexWrap: 'wrap' }}>
                  {i.rank ? <b style={{ opacity: 0.5, fontSize: 12, flex: '0 0 auto' }}>#{i.rank}</b> : null}
                  <a href={i.applyUrl ?? i.url} target="_blank" rel="noreferrer noopener" title={i.title} style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{i.title}</a>
                  {i.experience ? <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 999, background: 'color-mix(in srgb, var(--info) 18%, transparent)', color: 'var(--info)' }}>{i.experience}</span> : null}
                  {i.salaryText ? <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 999, background: 'color-mix(in srgb, var(--success) 18%, transparent)', color: 'var(--success)' }}>{i.salaryText}</span> : null}
                  {i.metric ? <span style={{ flex: '0 0 auto', fontSize: 11, padding: '1px 8px', borderRadius: 999, background: 'color-mix(in srgb, var(--accent) 22%, transparent)', color: 'var(--accent-text)' }}>{i.metric.value} {i.metric.label}</span> : null}
                  {i.snippet ? <button type="button" onClick={() => setOpenKey(open ? null : key)} style={{ fontSize: 10, padding: '0 5px', cursor: 'pointer' }}>{open ? 'Hide' : 'More'}</button> : null}
                </div>
                <div style={{ fontSize: 12, opacity: 0.6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: open ? 'normal' : 'nowrap' }}>
                  {i.company ? `${i.company} · ` : ''}{names?.[i.siteId] ?? i.siteId}{i.tag ? ` · ${i.tag}` : ''}{i.snippet ? ` · ${i.snippet.replace(/\s+/g, ' ')}` : ''}{open && i.skills?.length ? ` · Skills: ${i.skills.join(', ')}` : ''}
                </div>
              </div>
              <span style={{ fontSize: 11, opacity: 0.55, whiteSpace: 'nowrap' }}>{when(i.fetchedAt)}</span>
            </li>
          )
        })}
        </ul>)}
      <nav style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }} aria-label="Pages">
        <button type="button" disabled={!page || page.page <= 1} onClick={() => setQ((v) => ({ ...v, page: v.page - 1 }))}>← Previous</button>
        <small data-testid="stored-page">Page {page?.page ?? 1} of {page?.pages ?? 1}{page ? ` · ${page.total} items` : ''}</small>
        <button type="button" disabled={!page || page.page >= page.pages} onClick={() => setQ((v) => ({ ...v, page: v.page + 1 }))}>Next →</button>
      </nav>
    </section>
  )
}
