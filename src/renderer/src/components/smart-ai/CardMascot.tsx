import React, { useEffect, useRef, useState } from 'react'
import type { AgentScope } from '../../../../shared/contracts/collections'
import type { CardLevelId } from '../../../../shared/card-levels'
import type { AppSettings } from '../../../../shared/ipc-contract'
import { useCardAiName } from '../xomni-voice/useCardAiName'
import { XomniVoiceControls } from '../xomni-voice/XomniVoiceControls'
import type { MascotExpression } from './mascot/mascot-packs'
import { MascotAvatar } from './mascot/MascotAvatar'
import { MascotEditPanel } from './mascot/MascotEditPanel'
import { useMascotDrag } from './mascot/use-mascot-drag'
import { useMascotSize } from './mascot/use-mascot-size'

/** Mirrors the global Mascot setting (enabled + colour package), live. */
function useMascotSettings(): Pick<AppSettings, 'mascotEnabled' | 'mascotPack'> {
  const [s, setS] = useState<Pick<AppSettings, 'mascotEnabled' | 'mascotPack'>>({ mascotEnabled: true, mascotPack: 'purple' })
  useEffect(() => {
    let live = true
    void window.api?.app?.getSettings?.().then((next) => { if (live) setS({ mascotEnabled: next.mascotEnabled, mascotPack: next.mascotPack }) })
    const onChange = (e: Event): void => {
      const next = (e as CustomEvent<AppSettings>).detail
      if (next) setS({ mascotEnabled: next.mascotEnabled, mascotPack: next.mascotPack })
    }
    window.addEventListener('orbit:settings-changed', onChange)
    return () => { live = false; window.removeEventListener('orbit:settings-changed', onChange) }
  }, [])
  return s
}

/**
 * Floating assistant bubble: stays docked over every page inside a card (Xomni, Goals, MCP, Logs, ...).
 * Click once to pick it up — it follows the pointer with no need to hold anything down, until you
 * click again to put it down anywhere on the card's own screen. Double-click to chat or talk.
 * Triple-click to resize it, up to filling most of the card's screen.
 */
export function CardMascot({
  scope,
  id,
  title,
  level
}: {
  scope: AgentScope
  id: string
  title?: string
  level?: CardLevelId | 'app'
}): React.JSX.Element {
  const aiName = useCardAiName(id, level)
  const { mascotEnabled, mascotPack } = useMascotSettings()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [carrying, setCarrying] = useState(false)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [voiceStage, setVoiceStage] = useState<'idle' | 'listening'>('idle')
  const [answer, setAnswer] = useState('')
  const [failed, setFailed] = useState(false)
  const [offline, setOffline] = useState(false)
  const [weak, setWeak] = useState(false)
  const [sleepyIdle, setSleepyIdle] = useState(false)
  const lastActivity = useRef(Date.now())
  const mascotRef = useRef<HTMLDivElement>(null)
  const { size, isFull, setSize, toggleFullScreen } = useMascotSize(mascotRef)

  const touch = (): void => { lastActivity.current = Date.now(); setSleepyIdle(false) }

  const handleTap = (count: number): void => {
    touch()
    if (count >= 3) { setEditing((v) => !v); setOpen(false) } else if (count === 2) { setOpen((v) => !v); setEditing(false) } else { setCarrying(true); setOpen(false); setEditing(false) }
  }

  const { pos, dragging, onPointerDown, placeAt, persistPos } = useMascotDrag(mascotRef, size, handleTap)

  const orbPointerDown = (e: React.PointerEvent): void => {
    if (carrying) { setCarrying(false); persistPos(); touch(); return }
    onPointerDown(e)
  }

  useEffect(() => {
    if (!carrying) return undefined
    const onMove = (e: PointerEvent): void => {
      const container = mascotRef.current?.parentElement
      if (!container) return
      const rect = container.getBoundingClientRect()
      placeAt(e.clientX - rect.left - size / 2, e.clientY - rect.top - size / 2)
    }
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { setCarrying(false); persistPos() } }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('keydown', onKey) }
  }, [carrying, placeAt, persistPos, size])

  useEffect(() => {
    const t = setInterval(() => { if (!open && !dragging && !carrying && Date.now() - lastActivity.current > 3 * 60_000) setSleepyIdle(true) }, 30_000)
    return () => clearInterval(t)
  }, [open, dragging, carrying])

  const expression: MascotExpression =
    offline ? 'offline'
      : voiceStage === 'listening' ? 'searching'
        : busy ? 'thinking'
          : failed ? 'error'
            : weak ? 'surprised'
              : answer ? 'happy'
                : open ? 'excited'
                  : sleepyIdle ? 'sleepy'
                    : 'idle'

  const ask = async (): Promise<void> => {
    const message = draft.trim()
    if (!message || busy) return
    touch(); setBusy(true); setAnswer(''); setFailed(false); setWeak(false); setDraft('')
    try {
      const r = await window.api.collections.agentAsk({ scope, id, message })
      setOffline(false)
      if (r.ok) { setAnswer(r.value.answer); setWeak(Boolean(r.value.weak)) } else { setFailed(true); setAnswer(r.error ?? 'Could not answer right now.') }
    } catch {
      setOffline(true); setAnswer('Could not reach the agent — check the connection and try again.')
    } finally { setBusy(false) }
  }

  if (mascotEnabled === false) return <></>

  return (
    <div
      ref={mascotRef}
      className="card-mascot"
      data-testid="card-mascot"
      style={pos ? { left: pos.left, top: pos.top, right: 'auto', bottom: 'auto' } : undefined}
    >
      {editing ? (
        <MascotEditPanel
          size={size}
          isFull={isFull}
          onChangeSize={setSize}
          onToggleFullScreen={toggleFullScreen}
          onClose={() => setEditing(false)}
        />
      ) : null}
      {open ? (
        <div className="card-mascot-popover" data-testid="card-mascot-popover" role="dialog" aria-label={`Talk to ${aiName}`}>
          <div className="card-mascot-head">
            <span className="card-mascot-dot" aria-hidden="true" />
            <strong>{aiName}</strong>
            {title ? <span className="u-muted card-mascot-sub">· {title}</span> : null}
            <button type="button" className="card-mascot-close" onClick={() => { touch(); setOpen(false) }} aria-label="Close">×</button>
          </div>
          <div className="card-mascot-voice">
            <XomniVoiceControls
              cardId={id}
              cardLabel={title}
              cardLevel={typeof level === 'string' ? level : undefined}
              aiName={aiName}
              mode="normal"
              history={() => []}
              onStreamUpdate={(_turnId, kind) => {
                touch()
                if (kind === 'capturing' || kind === 'stt') setVoiceStage('listening')
                else if (kind === 'done' || kind === 'error') setVoiceStage('idle')
              }}
              onTurn={(res) => { setFailed(false); setOffline(false); setWeak(false); setVoiceStage('idle'); setAnswer(res.reply) }}
            />
          </div>
          {busy ? <div className="u-muted card-mascot-busy">Thinking…</div> : null}
          {answer ? <div className="card-mascot-answer" data-testid="card-mascot-answer">{answer}</div> : null}
          <form
            className="card-mascot-form"
            onSubmit={(e) => { e.preventDefault(); void ask() }}
          >
            <input
              aria-label={`Ask ${aiName}`}
              value={draft}
              onChange={(e) => { touch(); setDraft(e.target.value) }}
              placeholder={`Ask ${aiName}…`}
              disabled={busy}
              data-testid="card-mascot-input"
            />
            <button type="submit" disabled={busy || !draft.trim()} data-testid="card-mascot-send" aria-label="Send">↑</button>
          </form>
        </div>
      ) : null}
      <button
        type="button"
        className={`card-mascot-orb${dragging ? ' is-dragging' : ''}${carrying ? ' is-carrying' : ''}`}
        data-testid="card-mascot-toggle"
        onPointerDown={orbPointerDown}
        title={`Talk to ${aiName} — click to move me, double-click to chat, triple-click to resize`}
        aria-label={`Talk to ${aiName}`}
        aria-expanded={open}
      >
        <MascotAvatar pack={mascotPack} expression={expression} size={size} spin={busy} />
      </button>
    </div>
  )
}
