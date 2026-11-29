import React, { useState } from 'react'
import type { DataPlaceView } from '../../../shared/data-places'

const size = (b: number): string => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`)

/** Settings → Where my data is: every folder the app writes under ~/.cosmic, what is in it, how big it is and how long it is kept. Read only. */
export function DataPlacesList(): React.JSX.Element {
  const [list, setList] = useState<DataPlaceView[] | null>(null); const [error, setError] = useState<string | null>(null)
  const load = (): void => { void window.api?.collections?.dataPlaces?.().then((r) => { if (r?.ok) { setList(r.value); setError(null) } else if (r) setError(r.error) }).catch(() => setError('Could not read the folders.')) }
  return (
    <details className="settings-row" data-testid="data-places" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open && !list) load() }}>
      <summary>Where my data is</summary>
      {error ? <p role="alert" className="settings-hint">{error}</p> : null}
      {list ? <ul>{list.map((p) => <li key={p.dir} data-testid={`place-${p.dir}`}><b>{p.label}</b> — <code>{p.path}</code> · {p.exists ? `${size(p.bytes)} in ${p.files} file${p.files === 1 ? '' : 's'}` : 'not created yet'}<br /><small>{p.keeps} Kept: {p.retention}.</small></li>)}</ul> : <p className="settings-hint">Open to read the folders.</p>}
    </details>
  )
}
