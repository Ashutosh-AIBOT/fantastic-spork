import React, { useEffect, useState } from 'react'

/** Compact setup card shown when neither Groq key nor offline voice models are installed yet. */
export function VoiceSetupCard({
  onReady,
  onClose
}: {
  onReady: () => void
  onClose: () => void
}): React.JSX.Element {
  const [groqKey, setGroqKey] = useState('')
  const [busy, setBusy] = useState(false)
  const [prog, setProg] = useState<{ step: string; pct: number } | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    const unsub = window.api?.collections?.onXomniVoiceDownloadProgress?.((p) => {
      setProg({ step: p.step, pct: p.pct })
    })
    return () => { unsub?.() }
  }, [])

  const saveGroq = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!groqKey.trim()) { setErr('Enter a Groq API key.'); return }
    setBusy(true); setErr('')
    try {
      const r = await window.api.collections.xomniVoiceSave({ groqApiKey: groqKey.trim() })
      if (r?.ok) onReady()
      else setErr(r?.error || 'Could not save Groq key.')
    } catch (ex) { setErr(ex instanceof Error ? ex.message : String(ex)) }
    finally { setBusy(false) }
  }

  const downloadLocal = async (): Promise<void> => {
    setBusy(true); setErr('')
    setProg({ step: 'Starting voice model download…', pct: 0 })
    try {
      const r = await window.api.collections.xomniVoiceModelsDownload()
      if (r?.ok && r.value.ready) onReady()
      else setErr(r?.ok ? `Missing: ${r.value.missing.join(', ')}` : (r?.error || 'Download failed.'))
    } catch (ex) { setErr(ex instanceof Error ? ex.message : String(ex)) }
    finally { setBusy(false) }
  }

  const box: React.CSSProperties = { background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: 9, display: 'flex', flexDirection: 'column', gap: 6 }
  const btn: React.CSSProperties = { fontSize: 11, fontWeight: 600, padding: '5px 10px', borderRadius: 8, border: 'none', cursor: busy ? 'wait' : 'pointer', color: '#fff' }

  return (
    <div style={{ position: 'fixed', right: 24, bottom: 78, zIndex: 1200, width: 340, background: 'var(--bg-elevated, #222120)', border: '1px solid var(--border-strong)', borderRadius: 14, padding: 12, boxShadow: '0 16px 40px rgba(0,0,0,0.45)', display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700 }}>
        <span>🎙️ Setup Real-Time Voice</span>
        <button type="button" onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 14 }}>✕</button>
      </div>
      <small className="u-muted" style={{ fontSize: 11 }}>Choose Cloud (0 MB) or Offline Local (~750 MB) to start talking:</small>

      <form onSubmit={(e) => void saveGroq(e)} style={box}>
        <div style={{ fontSize: 11.5, fontWeight: 600 }}>☁️ Cloud Text Gen (0 MB · Groq LLM + Local STT/TTS)</div>
        <small className="u-muted" style={{ fontSize: 10 }}>Uses local Whisper STT + Groq Llama 8B text gen + Edge-TTS voices.</small>
        <div style={{ display: 'flex', gap: 6 }}>
          <input type="password" value={groqKey} onChange={(e) => setGroqKey(e.target.value)} placeholder="gsk_... Groq API Key" style={{ flex: 1, fontSize: 11, padding: '4px 8px', borderRadius: 7, border: '1px solid var(--border-subtle)', background: 'rgba(0,0,0,0.28)', color: 'var(--text)' }} />
          <button type="submit" disabled={busy} style={{ ...btn, background: '#16a34a' }}>Save &amp; Start</button>
        </div>
      </form>

      <div style={box}>
        <div style={{ fontSize: 11.5, fontWeight: 600 }}>💻 Offline Local (~750 MB · Windows &amp; Linux)</div>
        <small className="u-muted" style={{ fontSize: 10 }}>Downloads Whisper Small (359 MB) + Kokoro (384 MB) + Smart-Turn (8 MB). Uses NVIDIA NIM or Groq.</small>
        {prog ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontSize: 10.5, color: '#86efac' }}>{prog.step} ({prog.pct}%)</div>
            <div style={{ height: 5, borderRadius: 99, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
              <div style={{ width: `${prog.pct}%`, height: '100%', background: '#22c55e', transition: 'width 150ms ease' }} />
            </div>
          </div>
        ) : (
          <button type="button" disabled={busy} onClick={() => void downloadLocal()} style={{ ...btn, background: '#d97757', width: '100%' }}>
            ⬇️ Download &amp; Setup Local Voice
          </button>
        )}
      </div>

      {err ? <small style={{ color: '#f87171', fontSize: 10.5 }}>{err}</small> : null}
    </div>
  )
}
