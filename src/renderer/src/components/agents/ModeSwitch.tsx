import React from 'react'
import { CHAT_MODES, type ChatMode } from '../../lib/chats/chat-mode'

/** Chat / Goals / System, like Claude's Chat / Code switch. The mode is remembered per card. */
export function ModeSwitch({ mode, onChange }: { mode: ChatMode; onChange: (m: ChatMode) => void }): React.JSX.Element {
  return (
    <div role="radiogroup" aria-label="Chat mode" data-testid="mode-switch" className="cx-modes">
      {CHAT_MODES.map((m) => (
        <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} title={m.hint} data-testid={`mode-${m.id}`} className={`cx-mode${mode === m.id ? ' on' : ''}`} onClick={() => onChange(m.id)}>{m.label}</button>
      ))}
    </div>
  )
}
