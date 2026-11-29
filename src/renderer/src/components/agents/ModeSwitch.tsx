import React from 'react'
import { CHAT_MODES, QUICK, type ChatMode } from '../../lib/chats/chat-mode'
import { DayDraft } from './DayDraft'

/** Chat / Goals / System, like Claude's Chat / Code switch. It sits in the chat list on the left, just above "+ New chat". The mode is remembered per card. */
export function ModeSwitch({ mode, onChange }: { mode: ChatMode; onChange: (m: ChatMode) => void }): React.JSX.Element {
  return (
    <div role="radiogroup" aria-label="Chat mode" data-testid="mode-switch" className="cx-modes">
      {CHAT_MODES.map((m) => (
        <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} title={m.hint} data-testid={`mode-${m.id}`} className={`cx-mode${mode === m.id ? ' on' : ''}`} onClick={() => onChange(m.id)}>{m.label}</button>
      ))}
    </div>
  )
}

/** What belongs to the mode in the chat itself: today's draft plan (Goals) and the one-click starters. */
export function ModeExtras({ mode, onQuick }: { mode: ChatMode; onQuick?: (text: string) => void }): React.JSX.Element {
  return (
    <>
      {mode === 'goals' ? <DayDraft /> : null}
      {onQuick && QUICK[mode].length ? <div className="cx-quick" data-testid="mode-quick">{QUICK[mode].map((q) => <button key={q.id} type="button" className="cx-mode" data-testid={`quick-${q.id}`} onClick={() => onQuick(q.text)}>{q.label}</button>)}</div> : null}
    </>
  )
}
