import React, { useCallback, useEffect, useState } from 'react'

export const VOICE_MIC_PERM_KEY = 'cosmic:voice-mic-perm'
export const VOICE_OUT_HINT_KEY = 'cosmic:voice-output-hint'
export const VOICE_TTS_KEY = 'cosmic:voice-tts-voice'
export type VoiceMicPermMode = 'always' | 'ask'

export const GIRL_VOICES = [
  { id: 'en-US-AvaMultilingualNeural', label: '👩 Ava (Warm Girl · EN/Hinglish)' },
  { id: 'en-US-EmmaMultilingualNeural', label: '👩 Emma (Cheerful Girl · EN/Hinglish)' },
  { id: 'en-IN-NeerjaExpressiveNeural', label: '👩 Neerja (Indian Girl · EN/Hinglish)' },
  { id: 'hi-IN-SwaraNeural', label: '👩 Swara (Hindi Girl · HI/Hinglish)' },
  { id: 'en-GB-SoniaNeural', label: '👩 Sonia (Soft British Girl · EN)' }
] as const

export function readMicPermMode(): VoiceMicPermMode {
  try { return localStorage.getItem(VOICE_MIC_PERM_KEY) === 'ask' ? 'ask' : 'always' } catch { return 'always' }
}

export function readVoicePreference(): string {
  try { return localStorage.getItem(VOICE_TTS_KEY) || GIRL_VOICES[0].id } catch { return GIRL_VOICES[0].id }
}

interface OutDev { id: string; label: string; kind: 'buds' | 'speaker' | 'other'; isDefault: boolean }

function saveOutputHint(dev?: { id: string; kind: string; label: string }): void {
  if (!dev) return
  try {
    localStorage.setItem(VOICE_OUT_HINT_KEY, JSON.stringify({ id: dev.id, kind: dev.kind, label: dev.label }))
    window.dispatchEvent(new CustomEvent('cosmic:audio-output-changed', { detail: dev }))
  } catch { /* ignore */ }
}

/** Audio Output (Bluetooth Buds / Laptop Speaker) & Mic Permission selector in the Right Sidebar. */
export function RightSidebarAudio(): React.JSX.Element {
  const [outputs, setOutputs] = useState<OutDev[]>([])
  const [selectedOut, setSelectedOut] = useState('')
  const [micPerm, setMicPerm] = useState<VoiceMicPermMode>(() => readMicPermMode())
  const [voiceId, setVoiceId] = useState<string>(() => readVoicePreference())
  const [lang, setLang] = useState<'auto' | 'en' | 'hi'>('auto')
  const [modelsReady, setModelsReady] = useState<boolean | null>(null)
  const [dlMsg, setDlMsg] = useState('')
  const [status, setStatus] = useState('')

  const refresh = useCallback(async () => {
    const r = await window.api?.collections?.xomniVoiceAudioOutputs?.()
    if (r?.ok && Array.isArray(r.value)) {
      setOutputs(r.value)
      const def = r.value.find((d) => d.isDefault)
      if (def) { setSelectedOut(def.id); saveOutputHint(def) }
    }
  }, [])

  useEffect(() => {
    void refresh()
    void window.api?.collections?.xomniVoiceGet?.().then((r) => { if (r?.ok) setLang(r.value.language) }).catch(() => undefined)
    void window.api?.collections?.xomniVoiceModelsStatus?.().then((r) => { if (r?.ok) setModelsReady(r.value.ready) }).catch(() => undefined)
    const unsub = window.api?.collections?.onXomniVoiceDownloadProgress?.((p) => { setDlMsg(`${p.step} ${p.pct}%`) })
    return () => { unsub?.() }
  }, [refresh])

  const changeOutput = async (id: string): Promise<void> => {
    setSelectedOut(id)
    const r = await window.api?.collections?.xomniVoiceSetAudioOutput?.(id)
    if (r?.ok && r.value.switched) {
      setStatus(`Active: ${r.value.device?.label ?? id}`)
      saveOutputHint(r.value.device)
      void refresh()
    }
  }

  const togglePerm = (mode: VoiceMicPermMode): void => {
    setMicPerm(mode)
    try { localStorage.setItem(VOICE_MIC_PERM_KEY, mode) } catch { /* ignore */ }
  }

  const changeVoice = (id: string): void => {
    setVoiceId(id)
    try { localStorage.setItem(VOICE_TTS_KEY, id) } catch { /* ignore */ }
  }

  const changeLang = (next: 'auto' | 'en' | 'hi'): void => {
    setLang(next)
    void window.api?.collections?.xomniVoiceSave?.({ language: next }).catch(() => undefined)
  }

  return (
    <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: 9, display: 'flex', flexDirection: 'column', gap: 7 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, fontWeight: 600 }}>
        <span>🎧 Audio &amp; Voice</span>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {modelsReady === false ? (
            <button type="button" onClick={() => { setDlMsg('Starting…'); void window.api?.collections?.xomniVoiceModelsDownload?.().then((r) => { if (r?.ok && r.value.ready) { setModelsReady(true); setDlMsg('') } }) }} style={{ background: 'rgba(217,119,87,0.18)', border: '1px solid rgba(217,119,87,0.5)', borderRadius: 6, color: '#f3a68c', cursor: 'pointer', fontSize: 10, padding: '1px 6px' }}>
              {dlMsg || '⬇️ Setup Models'}
            </button>
          ) : modelsReady === true ? <span style={{ fontSize: 10, color: '#86efac' }}>● Local Ready</span> : null}
          <button type="button" onClick={() => void refresh()} title="Refresh connected audio devices" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border-subtle)', borderRadius: 6, color: 'var(--text-muted)', cursor: 'pointer', fontSize: 11, padding: '1px 6px' }}>↻</button>
        </div>
      </div>
      <select
        aria-label="Audio output device"
        className="rc-select"
        value={selectedOut}
        onChange={(e) => void changeOutput(e.target.value)}
        style={{ fontSize: 11, width: '100%', borderRadius: 8, padding: '5px 8px' }}
      >
        {outputs.length === 0 ? <option value="">Default system audio</option> : null}
        {outputs.map((d) => (
          <option key={d.id} value={d.id}>{d.label}{d.isDefault ? ' (Active)' : ''}</option>
        ))}
      </select>
      {status ? <small className="u-muted" style={{ fontSize: 10 }}>{status}</small> : null}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, gap: 6 }}>
        <span className="u-muted">Mic</span>
        <div style={{ display: 'inline-flex', gap: 4 }}>
          <button type="button" className={`cx-mode${micPerm === 'always' ? ' on' : ''}`} onClick={() => togglePerm('always')} style={{ fontSize: 10, padding: '2px 8px' }}>Always Allow</button>
          <button type="button" className={`cx-mode${micPerm === 'ask' ? ' on' : ''}`} onClick={() => togglePerm('ask')} style={{ fontSize: 10, padding: '2px 8px' }}>Ask Each Time</button>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, gap: 6 }}>
        <span className="u-muted">Voice</span>
        <select aria-label="Voice persona" className="rc-select" value={voiceId} onChange={(e) => changeVoice(e.target.value)} style={{ fontSize: 11, flex: 1, borderRadius: 8, padding: '4px 8px' }}>
          {GIRL_VOICES.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
        </select>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, gap: 6 }}>
        <span className="u-muted">Lang</span>
        <div style={{ display: 'inline-flex', gap: 4 }}>
          {(['auto', 'en', 'hi'] as const).map((l) => (
            <button key={l} type="button" className={`cx-mode${lang === l ? ' on' : ''}`} onClick={() => changeLang(l)} style={{ fontSize: 10, padding: '2px 8px' }}>
              {l === 'auto' ? 'Auto (EN+HI)' : l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
