import React, { useCallback, useEffect, useState } from 'react'

const api = (): Window['api']['collections'] => window.api.collections
const TOPICS = ['ai-models', 'rag-search', 'scrapers', 'ui', 'security', 'tools']
type Row = { name: string; tag: { from: string; when: string; why: string; licence?: string; scan?: { clean: boolean; report?: string } } | null }

/**
 * Work folder tools (plan v4 §V): get an open-source repo from GitHub into the quarantine (never run, scanned first,
 * moved to a topic only when clean), and move the loose Desktop scan reports into 60-reports (asks first).
 */
export function OpenSourceSection(): React.JSX.Element {
  const [rows, setRows] = useState<Row[]>([])
  const [reports, setReports] = useState<string[]>([])
  const [url, setUrl] = useState('')
  const [why, setWhy] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    const r = await api().openSourceList(); if (r.ok) setRows(r.value)
    const t = await api().workFolderTidyList(); if (t.ok) setReports(t.value)
  }, [])
  useEffect(() => { void load() }, [load])
  const get = async (): Promise<void> => { setBusy(true); setMsg('Downloading into quarantine and scanning… (nothing in it is run)'); const r = await api().openSourceFetch({ url, why }); setBusy(false); setMsg(r.ok ? 'In quarantine. Release it to a topic once the scan is clean.' : r.error); if (r.ok) { setUrl(''); setWhy('') } await load() }
  return (
    <section data-testid="opensource" style={{ display: 'grid', gap: 8, margin: '10px 0' }}>
      <strong style={{ fontSize: 13 }}>Open-source downloads (10-opensource)</strong>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <input aria-label="GitHub repo address" placeholder="https://github.com/owner/repo" value={url} onChange={(e) => setUrl(e.target.value)} style={{ width: 260 }} />
        <input aria-label="Why you need it" placeholder="why (kept in its tag)" value={why} onChange={(e) => setWhy(e.target.value)} style={{ width: 180 }} />
        <button type="button" className="btn secondary" disabled={busy || !url.trim()} onClick={() => void get()}>Get into quarantine</button>
      </div>
      <ul data-testid="opensource-list" style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, display: 'grid', gap: 4 }}>
        {rows.map((r) => (
          <li key={r.name}>{r.name} · {r.tag?.licence ?? '?'} · {r.tag?.scan ? (r.tag.scan.clean ? '✓ scan clean' : `⚠ ${r.tag.scan.report ?? 'not clean'}`) : 'not scanned'}
            {r.tag?.scan?.clean && <select aria-label={`Release ${r.name}`} defaultValue="" onChange={(e) => { if (e.target.value) void api().openSourceRelease({ name: r.name, topic: e.target.value }).then((x) => { setMsg(x.ok ? `Moved to ${x.value}` : x.error); void load() }) }}><option value="">release to…</option>{TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}</select>}
          </li>
        ))}
      </ul>
      {reports.length > 0 && (
        <div data-testid="tidy" style={{ fontSize: 13 }}>
          {reports.length} scan report{reports.length === 1 ? '' : 's'} lying on the Desktop.{' '}
          <button type="button" className="btn ghost" onClick={() => { if (window.confirm(`Move ${reports.length} scan-report files from the Desktop to Cosmic-Work/60-reports/scans?`)) void api().workFolderTidyMove({ names: reports }).then((x) => { setMsg(x.ok ? `Moved ${x.value.length} reports.` : x.error); void load() }) }}>Move them to 60-reports</button>
        </div>
      )}
      {msg && <span role="status" style={{ fontSize: 13 }}>{msg}</span>}
    </section>
  )
}
