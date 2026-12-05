import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { XomniVoiceTurnRes } from '../../../../shared/xomni-voice'
import { playVoiceAudioChunk, saveVoiceOutputHint, stopVoiceAudio, unlockVoiceAudio } from './audio-player'
import { readMicPermMode, readVoicePreference } from '../smart-ai/RightSidebarAudio'
import { useLiveVoiceVad } from './useLiveVoiceVad'
import { VoiceSetupCard } from './VoiceSetupCard'

const toBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onloadend = () => resolve(String(r.result || '').split(',')[1] || '')
    r.onerror = reject
    r.readAsDataURL(blob)
  })

/** ChatGPT/Gemini-style circular Mic + hands-free Live VAD mode beside Send in Xomni's composer. */
export function XomniVoiceControls({
  cardId,
  cardLabel,
  cardLevel,
  aiName,
  mode,
  history,
  onTurn,
  onGreet,
  onStreamUpdate
}: {
  cardId?: string
  cardLabel?: string
  cardLevel?: string
  aiName?: string
  /** The chat mode the owner is currently in — Goals/System voice turns reason against that mode's facts. */
  mode?: 'normal' | 'goals' | 'system'
  history: () => Array<{ role: 'user' | 'assistant'; content: string }>
  onTurn: (res: XomniVoiceTurnRes) => void
  onGreet?: (text: string) => void
  onStreamUpdate?: (turnId: string, kind: 'capturing' | 'stt' | 'delta' | 'done' | 'error', text: string) => void
}): React.JSX.Element {
  const [autoSpeak, setAutoSpeak] = useState(true)
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [pendingLive, setPendingLive] = useState(false)
  const [showSetup, setShowSetup] = useState(false)
  const [err, setErr] = useState('')
  const queueRef = useRef<Array<{ audioBase64: string; audioMime: string }>>([])
  const activeTurnRef = useRef<string | null>(null)
  const playingRef = useRef(false)
  const busyRef = useRef(false)

  useEffect(() => {
    void window.api?.collections?.xomniVoiceGet?.().then((r) => { if (r?.ok) setAutoSpeak(r.value.autoSpeak) }).catch(() => undefined)
  }, [])

  const playNext = useCallback((): void => {
    if (playingRef.current) return
    const next = queueRef.current.shift()
    if (!next) { setPlaying(false); return }
    playingRef.current = true
    setPlaying(true)
    void playVoiceAudioChunk(next.audioBase64, next.audioMime).finally(() => {
      playingRef.current = false
      if (queueRef.current.length > 0) playNext()
      else setPlaying(false)
    })
  }, [])

  const stopAudio = useCallback((): void => {
    queueRef.current = []
    stopVoiceAudio()
    playingRef.current = false
    setPlaying(false)
  }, [])

  const abortTurn = useCallback((): void => {
    stopAudio()
    if (activeTurnRef.current) {
      void window.api?.collections?.xomniVoiceAbort?.(activeTurnRef.current).catch(() => undefined)
      activeTurnRef.current = null
    }
    busyRef.current = false
    setBusy(false)
  }, [stopAudio])

  useEffect(() => {
    const unsub = window.api?.collections?.onXomniVoiceStream?.((ev) => {
      if (!activeTurnRef.current || ev.turnId !== activeTurnRef.current) return
      if (ev.type === 'stt') {
        onStreamUpdate?.(ev.turnId, 'stt', ev.transcript)
      } else if (ev.type === 'delta') {
        onStreamUpdate?.(ev.turnId, 'delta', ev.text)
      } else if (ev.type === 'audio' && autoSpeak && ev.audioBase64 && ev.audioMime) {
        queueRef.current.push({ audioBase64: ev.audioBase64, audioMime: ev.audioMime })
        playNext()
      } else if (ev.type === 'device') {
        saveVoiceOutputHint(ev.device)
      } else if (ev.type === 'done') {
        onStreamUpdate?.(ev.turnId, 'done', ev.result.reply)
        onTurn(ev.result)
      } else if (ev.type === 'error') {
        if (ev.error !== 'Turn aborted' && !ev.error.includes('Could not hear speech')) {
          setErr(ev.error)
          onStreamUpdate?.(ev.turnId, 'error', ev.error)
        } else {
          onStreamUpdate?.(ev.turnId, 'error', ev.error.includes('Could not hear speech') ? 'No speech detected.' : 'Stopped.')
        }
      }
    })
    return () => { unsub?.() }
  }, [autoSpeak, onStreamUpdate, onTurn, playNext])

  const sendBlob = useCallback(async (blob: Blob): Promise<void> => {
    const turnId = `vt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    if (activeTurnRef.current && activeTurnRef.current !== turnId) {
      void window.api?.collections?.xomniVoiceAbort?.(activeTurnRef.current).catch(() => undefined)
    }
    activeTurnRef.current = turnId
    busyRef.current = true
    setBusy(true)
    setErr('')
    onStreamUpdate?.(turnId, 'capturing', '')
    try {
      const audioBase64 = await toBase64(blob)
      const streamFn = window.api?.collections?.xomniVoiceTurnStream
      if (typeof streamFn === 'function') {
        const r = await streamFn({ turnId, audioBase64, mimeType: blob.type, cardId, cardLabel, aiName, mode, voice: readVoicePreference(), history: history() })
        if (!r?.ok && activeTurnRef.current === turnId && !r?.error?.includes('Could not hear speech')) setErr(r?.error || 'Voice failed')
      } else {
        const r = await window.api.collections.xomniVoiceTurn({ audioBase64, mimeType: blob.type, cardId, cardLabel, aiName, mode, voice: readVoicePreference(), history: history() })
        if (!r?.ok) { setErr(r?.error || 'Voice failed'); return }
        onTurn(r.value)
        if (autoSpeak && r.value.audioBase64 && r.value.audioMime) {
          queueRef.current.push({ audioBase64: r.value.audioBase64, audioMime: r.value.audioMime })
          playNext()
        }
      }
    } catch (e) {
      if (activeTurnRef.current === turnId) setErr(e instanceof Error ? e.message : String(e))
    } finally {
      if (activeTurnRef.current === turnId) {
        activeTurnRef.current = null
        busyRef.current = false
        setBusy(false)
      }
    }
  }, [autoSpeak, cardId, cardLabel, mode, history, onTurn, playNext])

  const { live, speaking, toggleLive, stopLive } = useLiveVoiceVad({
    isAiActive: () => playingRef.current || busyRef.current,
    onBargeIn: abortTurn,
    onUtterance: (blob) => { void sendBlob(blob) },
    onError: setErr
  })

  const startLiveInternal = async (): Promise<void> => {
    const greetPromise = window.api?.collections?.xomniVoiceGreet?.({ cardId, cardLabel, level: cardLevel, voice: readVoicePreference() })
    const started = await toggleLive()
    if (!started || !greetPromise) return
    try {
      const g = await greetPromise
      if (g?.ok && g.value.text) {
        onGreet?.(g.value.text)
        if (autoSpeak && g.value.audioBase64 && g.value.audioMime) {
          queueRef.current.push({ audioBase64: g.value.audioBase64, audioMime: g.value.audioMime })
          playNext()
        }
      }
    } catch { /* non-fatal */ }
  }

  const handleToggleLive = async (): Promise<void> => {
    setErr('')
    unlockVoiceAudio()
    if (live) { abortTurn(); stopLive(); return }
    try {
      const [cfgRes, modRes] = await Promise.all([
        window.api?.collections?.xomniVoiceGet?.(),
        window.api?.collections?.xomniVoiceModelsStatus?.()
      ])
      const hasGroq = Boolean(cfgRes?.ok && cfgRes.value.groqConfigured)
      const hasModels = Boolean(modRes?.ok && modRes.value.ready)
      if (!hasGroq && !hasModels) { setShowSetup(true); return }
    } catch { /* proceed */ }
    if (readMicPermMode() === 'ask') { setPendingLive(true); return }
    await startLiveInternal()
  }

  const statusLabel = live
    ? (speaking ? 'Live · Listening…' : busy ? 'Live · Replying…' : playing ? 'Live · Speaking…' : 'Live · Ready')
    : (busy ? 'Replying…' : playing ? 'Speaking…' : '')

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
      {showSetup ? (
        <VoiceSetupCard
          onClose={() => setShowSetup(false)}
          onReady={() => {
            setShowSetup(false)
            if (readMicPermMode() === 'ask') setPendingLive(true)
            else void startLiveInternal()
          }}
        />
      ) : null}
      {pendingLive ? (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 6px', borderRadius: 999, background: 'rgba(245,158,11,0.14)', border: '1px solid rgba(245,158,11,0.35)', fontSize: 11, color: '#fcd34d' }}>
          <span>Allow mic?</span>
          <button type="button" onClick={() => { setPendingLive(false); unlockVoiceAudio(); void startLiveInternal() }} style={{ border: 'none', background: '#22c55e', color: '#fff', borderRadius: 999, padding: '1px 7px', fontSize: 10, fontWeight: 600, cursor: 'pointer' }}>Allow</button>
          <button type="button" onClick={() => setPendingLive(false)} style={{ border: 'none', background: 'rgba(255,255,255,0.12)', color: 'var(--text)', borderRadius: 999, padding: '1px 6px', fontSize: 10, cursor: 'pointer' }}>Cancel</button>
        </span>
      ) : null}
      {err ? <span role="alert" style={{ fontSize: 11, color: '#f87171', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={err}>{err}</span> : null}
      {statusLabel ? (
        <span style={{ fontSize: 11, fontWeight: 500, color: speaking ? '#fca5a5' : live ? '#86efac' : 'var(--text-muted)', padding: '2px 8px', borderRadius: 999, background: speaking ? 'rgba(239,68,68,0.14)' : live ? 'rgba(34,197,94,0.14)' : 'rgba(255,255,255,0.06)', whiteSpace: 'nowrap' }}>
          {statusLabel}
        </span>
      ) : null}
      {playing ? (
        <button type="button" onClick={abortTurn} title="Stop voice playback" aria-label="Stop voice playback" style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid var(--border-strong)', background: 'rgba(255,255,255,0.06)', color: 'var(--text)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => void handleToggleLive()}
        title={live ? 'Stop hands-free Live Voice' : 'Start hands-free Live Voice (VAD + barge-in)'}
        style={{ height: 30, padding: '0 10px', borderRadius: 999, border: live ? 'none' : '1px solid var(--border-strong)', background: live ? '#16a34a' : 'rgba(255,255,255,0.06)', color: live ? '#fff' : 'var(--text)', fontSize: 11, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
      >
        {live ? '● Live' : '🎙 Live'}
      </button>
    </div>
  )
}
