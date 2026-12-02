import React, { useCallback, useEffect, useState } from 'react'
import { AI_MODES, type AiMode, type AiPoolKeyStats, type AiPoolView } from '../../../../shared/ai-pool'
import { XomniVoiceGlobalSettings } from '../xomni-voice/XomniVoiceGlobalSettings'

const api = (): Window['api']['collections'] => window.api.collections

const STATE_LABEL: Record<AiPoolKeyStats['state'], string> = { ready: 'ready', cooling: 'cooling', error: 'retrying', drained: 'no credit', invalid: 'rejected' }
const STATE_COLOR: Record<AiPoolKeyStats['state'], string> = { ready: 'var(--success)', cooling: 'var(--warning)', error: 'var(--warning)', drained: 'var(--danger)', invalid: 'var(--danger)' }

/** "in 12 s" / "at 05:30" for a cooling or drained key. */
export function untilLabel(until: number | null, now: number): string {
  if (!until) return ''
  const s = Math.max(0, Math.round((until - now) / 1000))
  return s < 120 ? `in ${s} s` : `at ${new Date(until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
}

/** One line: "3 keys · 120 requests/min · 2 ready · 1 cooling". */
export function capacityLine(v: AiPoolView): string {
  const s = v.stats
  const parts = [`${v.keys.length} key${v.keys.length === 1 ? '' : 's'}`, `${s.capacityRpm} requests/min`, `${s.ready} ready`]
  if (s.cooling) parts.push(`${s.cooling} cooling`)
  if (s.drained) parts.push(`${s.drained} no credit`)
  if (s.invalid) parts.push(`${s.invalid} rejected`)
  return parts.join(' · ')
}

/**
 * Settings → AI (plan v4 §S): the AI mode and the NVIDIA keys. Add as many keys as you like; when one is rate limited
 * or out of credit the app moves to the next on its own. Key values are typed once and never shown again.
 */
export function AiPoolSection(): React.JSX.Element {
  const [view, setView] = useState<AiPoolView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [label, setLabel] = useState('')
  const [value, setValue] = useState('')
  const [rpm, setRpm] = useState(40)
  const [warn, setWarn] = useState(false)
  const [now, setNow] = useState(Date.now())

  const load = useCallback(async () => {
    const r = await api().aiPoolView()
    if (r.ok) { setView(r.value); setError(null) } else setError(r.error)
  }, [])
  useEffect(() => {
    void load()
    const t = setInterval(() => { setNow(Date.now()); void load() }, 5000)
    return () => clearInterval(t)
  }, [load])

  const act = async (f: () => Promise<{ ok: boolean; error?: string }>, done?: string): Promise<boolean> => {
    const r = await f()
    if (!r.ok) { setError(r.error ?? 'Failed'); return false }
    setError(null); if (done) setNote(done); await load(); return true
  }

  const add = async (): Promise<void> => {
    if (view && view.keys.length >= 1 && !view.warnedMultiAccount && !warn) { setWarn(true); return }
    if (await act(() => api().aiPoolAdd({ label, value, rpm }), 'Key added.')) { setLabel(''); setValue(''); setWarn(false) }
  }

  const setMode = (mode: AiMode): void => { void act(() => api().aiPoolSetMode({ mode })) }

  return (
    <section data-testid="ai-pool" className="u-bt s-25dbd1a5">
      <strong>AI</strong>
      <div role="radiogroup" aria-label="AI mode" className="s-fabd50d3">
        {AI_MODES.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={view?.mode === m.id} title={m.hint} className={`btn ${view?.mode === m.id ? 'primary' : 'secondary'}`} onClick={() => setMode(m.id)}>
            {view?.mode === m.id ? '✓ ' : ''}{m.label}
          </button>
        ))}
      </div>
      <span data-testid="ai-mode-hint" className="settings-hint s-2a0ca835">
        {AI_MODES.find((m) => m.id === (view?.mode ?? 'cloud'))?.hint}
        {view && view.mode !== 'cloud' && (view.local ? ` · local model: ${view.local}` : ' · the local model is not installed yet (Local model below)')}
      </span>

      <strong className="s-a5418807">NVIDIA keys</strong>
      {view && <span data-testid="ai-pool-capacity" className="settings-hint s-2a0ca835">{capacityLine(view)}</span>}
      <ul className="s-ed2d2649">
        {view?.keys.map((k) => {
          const st = view.stats.keys.find((s) => s.id === k.id)
          return (
            <li key={k.id} data-testid={`ai-pool-key-${k.id}`} className="s-84e93cf4">
              <span className="s-2c5b5069">{k.label} <span className="s-31127fe2">{k.fingerprint}</span></span>
              {!k.enabled ? <span className="s-31127fe2">off</span> : st && (
                <span className="u-dyn-fg" style={{ '--dyn-fg': STATE_COLOR[st.state] }} title={st.lastError ?? ''}>● {STATE_LABEL[st.state]} {untilLabel(st.until, now)} · {st.usedToday} today</span>
              )}
              <label className="s-32e633dc">
                <input aria-label={`${k.label} requests per minute`} type="number" min={1} max={10000} defaultValue={k.rpm} className="s-09bcefcf" onBlur={(e) => { const n = Number(e.target.value); if (n && n !== k.rpm) void act(() => api().aiPoolUpdate({ id: k.id, rpm: n })) }} />/min
              </label>
              <label className="s-32e633dc">
                <input type="checkbox" aria-label={`Use ${k.label}`} checked={k.enabled} onChange={(e) => void act(() => api().aiPoolUpdate({ id: k.id, enabled: e.target.checked }))} /> use
              </label>
              <button type="button" className="btn ghost" onClick={() => void api().aiPoolTest({ id: k.id }).then((r) => { if (r.ok) { setNote(r.value.ok ? `${k.label}: works (${r.value.models} models).` : `${k.label}: ${r.value.error}`); void load() } else setError(r.error) })}>Test</button>
              {k.source === 'pool' && <button type="button" className="btn ghost" onClick={() => { if (window.confirm(`Remove ${k.label}?`)) void act(() => api().aiPoolRemove({ id: k.id }), 'Key removed.') }}>Remove</button>}
            </li>
          )
        })}
        {view && view.keys.length === 0 && <li className="settings-hint">No NVIDIA key yet. Add one below (build.nvidia.com → API key).</li>}
      </ul>

      <div className="s-996d16f8">
        <input aria-label="Key name" placeholder="Name (e.g. Account 2)" value={label} onChange={(e) => setLabel(e.target.value)} className="s-0a9e77da" />
        <input aria-label="NVIDIA key" type="password" autoComplete="off" placeholder="nvapi-…" value={value} onChange={(e) => setValue(e.target.value)} className="s-30080b58" />
        <input aria-label="Requests per minute" type="number" min={1} max={10000} value={rpm} onChange={(e) => setRpm(Number(e.target.value) || 40)} className="s-09bcefcf" />
        <button type="button" className="btn secondary" disabled={!value.trim()} onClick={() => void add()}>Add key</button>
      </div>
      {warn && (
        <div role="alert" data-testid="ai-pool-warning" className="u-bd-warn s-c1297837">
          Keys from several NVIDIA accounts: NVIDIA's terms may not allow splitting use over many accounts to raise limits, and a key can be blocked. A blocked key is simply skipped. Your choice.
          <div className="s-29e5e315">
            <button type="button" className="btn secondary" onClick={() => { void api().aiPoolAcknowledge().then(() => { setWarn(false); void load().then(() => add()) }) }}>I understand, add it</button>
            <button type="button" className="btn ghost" onClick={() => setWarn(false)}>Cancel</button>
          </div>
        </div>
      )}
      {note && <span className="settings-hint s-2a0ca835">{note}</span>}
      {error && <span role="alert" className="u-bad s-a5418807">{error}</span>}
      <XomniVoiceGlobalSettings />
    </section>
  )
}
