import React, { useCallback, useEffect, useState } from 'react'
import type { ArchivePackView, ArchiveView } from '../../../../shared/knowledge'

const api = (): Window['api']['collections'] => window.api.collections
const mb = (b: number): string => `${(b / 1048576).toFixed(1)} MB`

/** Where a pack is: staged here → uploaded → verified → removed from this laptop (restorable). */
export function packState(p: ArchivePackView): string {
  if (p.removedLocalAt) return 'in the archive only (restorable)'
  if (p.verifiedAt) return 'uploaded and verified — can be removed from this laptop'
  if (p.uploadedAt) return 'uploaded, not verified'
  return 'sealed, waiting to upload'
}

/**
 * Settings → Archive (plan v4 §U): old collected data sealed (on top of the vault key) and kept in a private GitHub
 * repo of the data account. Each step is your click: seal a month, upload (verified by downloading it again), remove
 * it from this laptop, restore it later.
 */
export function ArchiveSection(): React.JSX.Element {
  const [v, setV] = useState<ArchiveView | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => { const r = await api().archiveView(); if (r.ok) setV(r.value); else setMsg(r.error) }, [])
  useEffect(() => { void load() }, [load])
  const step = async (f: () => Promise<{ ok: boolean; error?: string }>, done: string): Promise<void> => { setBusy(true); const r = await f(); setBusy(false); setMsg(r.ok ? done : r.error ?? 'Failed'); await load() }
  return (
    <section data-testid="archive" style={{ display: 'grid', gap: 8, margin: '14px 0', paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
      <strong>Archive (encrypted, on GitHub)</strong>
      {v ? (
        <>
          <span className="settings-hint" style={{ margin: 0 }}>Private repo <code>{v.settings.repo}</code> (account {v.settings.account}) · keeps the last {v.settings.keepDays} days on this laptop. Sealed with the vault key + a key per pack; the repo is checked to be private before every upload.</span>
          <strong style={{ fontSize: 13 }}>Ready to archive ({v.candidates.length})</strong>
          {v.candidates.length === 0 && <span className="settings-hint" style={{ margin: 0 }}>Nothing older than {v.settings.keepDays} days.</span>}
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, display: 'grid', gap: 4 }}>
            {v.candidates.slice(0, 20).map((c) => <li key={`${c.source}|${c.month}`}>{c.month} · {c.source} · {c.items} items <button type="button" className="btn ghost" disabled={busy} onClick={() => void step(() => api().archiveBuild({ source: c.source, month: c.month }), `Sealed ${c.source} ${c.month}. Upload it below.`)}>Seal</button></li>)}
          </ul>
          {v.packs.length > 0 && <strong style={{ fontSize: 13 }}>Packs</strong>}
          <ul data-testid="archive-packs" style={{ margin: 0, paddingLeft: 18, fontSize: 13, display: 'grid', gap: 4 }}>
            {v.packs.map((p) => (
              <li key={p.id}>{p.month} · {p.source} · {p.items} items · {mb(p.bytes)} — {packState(p)}
                {!p.uploadedAt && <button type="button" className="btn ghost" disabled={busy} onClick={() => void step(() => api().archiveUpload({ id: p.id }), 'Uploaded and verified.')}>Upload</button>}
                {p.verifiedAt && !p.removedLocalAt && <button type="button" className="btn ghost" disabled={busy} onClick={() => { if (window.confirm(`Remove the text of ${p.items} archived items from this laptop? Titles, dates and summaries stay; Restore brings the text back.`)) void step(() => api().archiveRemoveLocal({ id: p.id }), 'Removed from this laptop (kept in the archive).') }}>Remove from laptop</button>}
                {p.removedLocalAt && <button type="button" className="btn ghost" disabled={busy} onClick={() => void step(() => api().archiveRestore({ id: p.id }), 'Restored.')}>Restore</button>}
              </li>
            ))}
          </ul>
        </>
      ) : <span className="settings-hint" style={{ margin: 0 }}>{msg ?? 'Loading…'}</span>}
      {v && msg && <span role="status" style={{ fontSize: 13 }}>{msg}</span>}
    </section>
  )
}
