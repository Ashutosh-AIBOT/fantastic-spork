import React, { useCallback, useEffect, useState } from 'react'
import type { LocalAiView, LocalModelId, WorkFolderView } from '../../../../shared/ai-pool'

const api = (): Window['api']['collections'] => window.api.collections
const STATE: Record<LocalAiView['state'], string> = { 'not-installed': 'not installed', stopped: 'installed · stopped (starts when used)', starting: 'starting…', running: 'running' }
const pct = (p: NonNullable<LocalAiView['installing']>): number => (p.total ? Math.floor((p.done / p.total) * 100) : 0)

/**
 * Settings → AI → Local model (plan v4 §T). Nothing is downloaded until you press Download; nothing runs until a local
 * request comes; it stops after 5 minutes idle. Shows size, memory, what it can do, and the work-folder place.
 */
export function LocalModelSection(): React.JSX.Element {
  const [v, setV] = useState<LocalAiView | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const load = useCallback(async () => { const r = await api().localAiStatus(); if (r.ok) setV(r.value); else setMsg(r.error) }, [])
  useEffect(() => { void load(); const t = setInterval(() => void load(), v?.installing ? 1000 : 5000); return () => clearInterval(t) }, [load, v?.installing])
  const run = async (f: () => Promise<{ ok: true; value: LocalAiView } | { ok: false; error: string }>): Promise<void> => { const r = await f(); if (r.ok) { setV(r.value); setMsg(null) } else setMsg(r.error) }

  if (!v) return <section data-testid="local-model" />
  const chosen = v.models.find((m) => m.id === v.chosen)
  return (
    <section data-testid="local-model" style={{ display: 'grid', gap: 8, margin: '10px 0' }}>
      <strong style={{ fontSize: 13 }}>Local model</strong>
      <span data-testid="local-model-state" className="settings-hint" style={{ margin: 0 }}>
        {STATE[v.state]}{chosen ? ` · ${chosen.label}` : ''} · {v.freeMemMb} MB memory free{v.diskMb ? ` · ${v.diskMb} MB on disk` : ''}
      </span>
      {v.models.map((m) => (
        <label key={m.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, opacity: m.fits ? 1 : 0.55 }}>
          <input type="radio" name="local-model" checked={v.chosen === m.id} disabled={!m.fits} onChange={() => void run(() => api().localAiSelect({ model: m.id as LocalModelId }))} />
          <span>{m.label} — {m.sizeMb} MB download, about {m.ramMb} MB memory while answering, {m.licence}. {m.can}.{m.installed ? ' ✓ installed' : ''}{m.fits ? '' : ' (not enough free memory on this laptop)'}</span>
        </label>
      ))}
      {v.installing ? (
        <div data-testid="local-model-progress" style={{ fontSize: 13 }}>Downloading {v.installing.what}: {pct(v.installing)}% ({Math.round(v.installing.done / 1048576)} / {Math.round(v.installing.total / 1048576)} MB) — it resumes if the network drops.</div>
      ) : (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {!chosen?.installed && <button type="button" className="btn secondary" onClick={() => void run(() => api().localAiInstall({ model: v.chosen }))}>Download {chosen?.label} ({chosen?.sizeMb} MB)</button>}
          {chosen?.installed && <button type="button" className="btn secondary" onClick={() => { setMsg('Starting the local model and asking it one question…'); void api().localAiTest().then((r) => { setMsg(r.ok ? `Works: “${r.value.reply}” (${Math.round(r.value.ms / 1000)} s)` : r.error); void load() }) }}>Test</button>}
          {v.state === 'running' && <button type="button" className="btn ghost" onClick={() => void run(() => api().localAiStop())}>Stop now</button>}
          {v.diskMb > 0 && <button type="button" className="btn ghost" onClick={() => { if (window.confirm('Delete the local model and runtime from this laptop?')) void run(() => api().localAiRemove({})) }}>Remove (free {v.diskMb} MB)</button>}
        </div>
      )}
      <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
        <input type="checkbox" checked={v.allowOnBattery} onChange={(e) => void run(() => api().localAiAllowBattery({ allow: e.target.checked }))} /> allow on battery
      </label>
      <span className="settings-hint" style={{ margin: 0 }}>Files: {v.folder}. Runs only while used, stops after 5 minutes idle, never more than one, half the CPU threads.</span>
      {v.lastError && <span style={{ fontSize: 12, color: 'var(--warning)' }}>Last stop: {v.lastError}</span>}
      {msg && <span role="status" style={{ fontSize: 13 }}>{msg}</span>}
    </section>
  )
}

/** Settings → Work folder (plan v4 §V): where it is, what each folder is for, create it on your click. */
export function WorkFolderSection(): React.JSX.Element {
  const [v, setV] = useState<WorkFolderView | null>(null)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => { void api().workFolderGet().then((r) => (r.ok ? setV(r.value) : setErr(r.error))) }, [])
  if (!v) return <section data-testid="work-folder" />
  return (
    <section data-testid="work-folder" style={{ display: 'grid', gap: 6, margin: '10px 0' }}>
      <strong style={{ fontSize: 13 }}>Work folder</strong>
      <span className="settings-hint" style={{ margin: 0 }}>{v.root}{v.exists ? '' : ' (not created yet)'}</span>
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, display: 'grid', gap: 2 }}>
        {v.dirs.map((d) => <li key={d.dir}><code>{d.dir}</code> — {d.about}{d.exists ? ' ✓' : ''}</li>)}
      </ul>
      {!v.dirs.every((d) => d.exists) && <button type="button" className="btn secondary" style={{ justifySelf: 'start' }} onClick={() => void api().workFolderCreate().then((r) => (r.ok ? setV(r.value) : setErr(r.error)))}>Create the folders</button>}
      {err && <span role="alert" style={{ color: 'var(--danger)', fontSize: 13 }}>{err}</span>}
    </section>
  )
}
