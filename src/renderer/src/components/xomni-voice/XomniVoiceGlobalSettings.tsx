import React, { useEffect, useState } from 'react'
import type { VoiceLang, VoiceLlmModel, XomniVoiceConfigView } from '../../../../shared/xomni-voice'

/** Isolated Global Groq Voice API key & model settings rendered alongside NVIDIA NIM in Global AI Settings. */
export function XomniVoiceGlobalSettings(): React.JSX.Element {
  const [cfg, setCfg] = useState<XomniVoiceConfigView | null>(null)
  const [keyDraft, setKeyDraft] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    void window.api?.collections?.xomniVoiceGet?.().then((r) => { if (r?.ok) setCfg(r.value) }).catch(() => undefined)
  }, [])

  const save = async (patch: Parameters<NonNullable<typeof window.api.collections.xomniVoiceSave>>[0], noteText: string): Promise<void> => {
    const r = await window.api?.collections?.xomniVoiceSave?.(patch)
    if (r?.ok) { setCfg(r.value); setKeyDraft(''); setMsg(noteText) }
  }

  return (
    <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <strong style={{ fontSize: 13 }}>🎙️ Groq API Key (Xomni Voice Text Gen Only)</strong>
        <span className="settings-hint">{cfg?.groqConfigured ? `Saved: ${cfg.groqKeyMask}` : 'Not set (Voice uses Local Whisper STT + NVIDIA NIM)'}</span>
      </div>
      <div className="ai-pool-add">
        <input aria-label="Groq Voice API key" type="password" autoComplete="off" placeholder="gsk_… (used only by Xomni Voice)" value={keyDraft} onChange={(e) => setKeyDraft(e.target.value)} className="s-30080b58" />
        <button type="button" className="btn secondary" disabled={!keyDraft.trim()} onClick={() => void save({ groqApiKey: keyDraft }, 'Groq Voice key saved.')}>Save Groq Key</button>
        {cfg?.groqConfigured ? <button type="button" className="btn ghost" onClick={() => void save({ groqApiKey: '' }, 'Groq Voice key cleared.')}>Clear</button> : null}
      </div>
      {cfg ? (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select aria-label="Voice LLM model" value={cfg.groqModel} onChange={(e) => void save({ groqModel: e.target.value as VoiceLlmModel }, 'Voice model updated.')} className="u-input" style={{ width: 'auto', fontSize: 12, padding: '6px 8px' }}>
            <option value="llama-3.1-8b-instant">Groq Llama 3.1 8B (Fastest)</option>
            <option value="llama-3.3-70b-versatile">Groq Llama 3.3 70B (Smartest)</option>
          </select>
          <select aria-label="Voice language" value={cfg.language} onChange={(e) => void save({ language: e.target.value as VoiceLang }, 'Voice language updated.')} className="u-input" style={{ width: 'auto', fontSize: 12, padding: '6px 8px' }}>
            <option value="auto">Auto (English + Hindi)</option>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>
        </div>
      ) : null}
      {msg ? <span className="settings-hint">{msg}</span> : null}
    </div>
  )
}
