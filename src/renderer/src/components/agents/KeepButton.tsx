import React, { useState } from 'react'
import { personOfCardId } from '../../../../shared/scraper-control'

/** "Keep": puts an answer you liked into Knowledge Desk → Important info (kept for all time, with this chat as its source). */
export function KeepButton({ cardId, msgId, text }: { cardId: string; msgId: number; text: string }): React.JSX.Element {
  const [state, setState] = useState<'idle' | 'kept' | 'again' | 'error'>('idle')
  const keep = async (): Promise<void> => {
    const title = text.replace(/[#*_`>|-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 110) || 'Kept answer'
    const r = await window.api?.collections?.deskAdd?.({ personId: personOfCardId(cardId), item: { kind: 'important', title, summary: text.slice(0, 900), url: `cosmic://chat/${cardId.replace(/[^a-z0-9._-]+/gi, '-')}/${msgId}`, source: 'chat', reason: 'You kept this answer from a chat.' } })
    setState(r?.ok ? 'kept' : r?.error === 'Already kept.' ? 'again' : 'error')
  }
  return <button type="button" className="pa-info-btn" data-testid="keep-answer" disabled={state === 'kept' || state === 'again'} title="Keep this answer in Knowledge Desk → Important info" onClick={() => void keep()}>{state === 'kept' ? '📌 Kept' : state === 'again' ? '📌 Already kept' : state === 'error' ? 'Could not keep' : '📌 Keep'}</button>
}
