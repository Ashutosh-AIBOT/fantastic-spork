import React, { useEffect, useRef, useState } from 'react'
import type { XomniVoiceTurnRes } from '../../../../shared/xomni-voice'

const toBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onloadend = () => resolve(String(r.result || '').split(',')[1] || '')
    r.onerror = reject
    r.readAsDataURL(blob)
  })

/** ChatGPT/Claude-style circular Mic button placed directly beside the Send button in Xomni's composer. */
export function XomniVoiceControls({
  cardId,
  cardLabel,
  history,
  onTurn
}: {
  cardId?: string
  cardLabel?: string
  history: () => Array<{ role: 'user' | 'assistant'; content: string }>
  onTurn: (res: XomniVoiceTurnRes) => void
}): React.JSX.Element {
  const [autoSpeak, setAutoSpeak] = useState(true)
  const [rec, setRec] = useState(false)
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [err, setErr] = useState('')
  const mediaRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    void window.api?.collections?.xomniVoiceGet?.().then((r) => { if (r?.ok) setAutoSpeak(r.value.autoSpeak) }).catch(() => undefined)
  }, [])

  const stopAudio = (): void => { audioRef.current?.pause(); audioRef.current = null; setPlaying(false) }

  const playAudio = (res: XomniVoiceTurnRes): void => {
    stopAudio()
    if (!res.audioBase64 || !res.audioMime) return
    const audio = new Audio(`data:${res.audioMime};base64,${res.audioBase64}`)
    audioRef.current = audio
    setPlaying(true)
    audio.onended = () => setPlaying(false)
    audio.onerror = () => setPlaying(false)
    void audio.play().catch(() => setPlaying(false))
  }

  const toggleMic = async (): Promise<void> => {
    setErr('')
    if (rec && mediaRef.current) { mediaRef.current.stop(); setRec(false); return }
    try {
      stopAudio()
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunksRef.current = []
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' })
        setBusy(true)
        try {
          const audioBase64 = await toBase64(blob)
          const r = await window.api.collections.xomniVoiceTurn({ audioBase64, mimeType: blob.type, cardId, cardLabel, history: history() })
          if (!r?.ok) { setErr(r?.error || 'Voice failed'); return }
          onTurn(r.value)
          if (autoSpeak) playAudio(r.value)
        } catch (e) { setErr(e instanceof Error ? e.message : String(e)) }
        finally { setBusy(false) }
      }
      mediaRef.current = mr
      mr.start()
      setRec(true)
    } catch { setErr('Microphone permission denied or unavailable.') }
  }

  const statusLabel = rec ? 'Ready · Listening…' : busy ? 'Thinking…' : playing ? 'AI speaking…' : ''

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
      {err ? <span role="alert" style={{ fontSize: 11, color: '#f87171', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={err}>{err}</span> : null}
      {statusLabel ? (
        <span style={{ fontSize: 11, fontWeight: 500, color: rec ? '#fca5a5' : 'var(--text-muted)', padding: '2px 8px', borderRadius: 999, background: rec ? 'rgba(239,68,68,0.14)' : 'rgba(255,255,255,0.06)', whiteSpace: 'nowrap' }}>
          {statusLabel}
        </span>
      ) : null}
      {playing ? (
        <button type="button" onClick={stopAudio} title="Stop voice playback" aria-label="Stop voice playback" style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--border-strong)', background: 'rgba(255,255,255,0.06)', color: 'var(--text)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => void toggleMic()}
        disabled={busy}
        title={busy ? 'Processing voice…' : rec ? 'Stop & send voice' : 'Voice chat (English / Hindi)'}
        aria-label={rec ? 'Stop recording' : 'Start voice'}
        style={{ width: 34, height: 34, borderRadius: '50%', border: rec ? 'none' : '1px solid var(--border-strong)', background: rec ? '#ef4444' : 'rgba(255,255,255,0.06)', color: rec ? '#fff' : 'var(--text)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.6 : 1, transition: 'background 150ms ease' }}
      >
        {rec ? (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="3" /></svg>
        ) : (
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="22" /></svg>
        )}
      </button>
    </div>
  )
}
