import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { XomniVoiceTurnRes } from '../../../../shared/xomni-voice'
import { playVoiceAudioChunk, saveVoiceOutputHint, stopVoiceAudio, unlockVoiceAudio } from './audio-player'
import { readMicPermMode, readVoicePreference } from '../smart-ai'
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
      const isActive = activeTurnRef.current === ev.turnId
      // "done"/"error" must resolve that turn's own chat placeholder even when a newer turn has
      // already taken over (e.g. live mode's barge-in aborts it) — otherwise the old "✨ …" message
      // is dropped along with its event and sits stuck forever instead of settling to an answer or "Stopped.".
      if (ev.type === 'done') {
        onStreamUpdate?.(ev.turnId, 'done', ev.result.reply)
        if (isActive) onTurn(ev.result)
        return
      }
      if (ev.type === 'error') {
        const stopped = ev.error === 'Turn aborted' || ev.error.includes('Could not hear speech')
        onStreamUpdate?.(ev.turnId, 'error', stopped ? (ev.error.includes('Could not hear speech') ? 'No speech detected.' : 'Stopped.') : ev.error)
        if (isActive && !stopped) setErr(ev.error)
        return
      }
      if (!isActive) return
      if (ev.type === 'stt') {
        onStreamUpdate?.(ev.turnId, 'stt', ev.transcript)
      } else if (ev.type === 'delta') {
        onStreamUpdate?.(ev.turnId, 'delta', ev.text)
      } else if (ev.type === 'audio' && autoSpeak && ev.audioBase64 && ev.audioMime) {
        queueRef.current.push({ audioBase64: ev.audioBase64, audioMime: ev.audioMime })
        playNext()
      } else if (ev.type === 'device') {
        saveVoiceOutputHint(ev.device)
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
        <span className="xv-pending-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 6px', borderRadius: 999, fontSize: 11 }}>
          <span>Allow mic?</span>
          <button type="button" onClick={() => { setPendingLive(false); unlockVoiceAudio(); void startLiveInternal() }} className="xv-allow-btn" style={{ borderRadius: 999, padding: '1px 7px', fontSize: 10, fontWeight: 600 }}>Allow</button>
          <button type="button" onClick={() => setPendingLive(false)} className="xv-cancel-btn" style={{ borderRadius: 999, padding: '1px 6px', fontSize: 10 }}>Cancel</button>
        </span>
      ) : null}
      {err ? <span role="alert" className="xv-err-text" style={{ fontSize: 11, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={err}>{err}</span> : null}
      {statusLabel ? (
        <span className={speaking ? 'xv-status-chip--speaking' : live ? 'xv-status-chip--live' : 'xv-status-chip--idle'} style={{ fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 999, whiteSpace: 'nowrap' }}>
          {statusLabel}
        </span>
      ) : null}
      {playing ? (
        <button type="button" onClick={abortTurn} title="Stop voice playback" aria-label="Stop voice playback" className="xv-stop-btn" style={{ width: 32, height: 32, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => void handleToggleLive()}
        title={live ? 'Stop hands-free Live Voice' : 'Start hands-free Live Voice (VAD + barge-in)'}
        className={live ? 'xv-live-btn--on' : 'xv-live-btn--off'}
        style={{ height: 30, padding: '0 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }}
      >
        {live ? '● Live' : '🎙 Live'}
      </button>
    </div>
  )
}
