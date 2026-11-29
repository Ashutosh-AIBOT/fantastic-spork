import React, { useState } from 'react'
import { FORMATS, readFormat, saveFormat, type AnswerFormat } from '../../lib/chats/chat-format'

/** Auto · Short · Detailed · Steps · Table: which shape of answer to ask the agent for. */
export function FormatChips({ id }: { id: string }): React.JSX.Element {
  const [f, setF] = useState<AnswerFormat>(() => readFormat(id))
  return (
    <div role="radiogroup" aria-label="Answer format" data-testid="format-chips" className="cx-modes">
      {FORMATS.map((x) => <button key={x.id} type="button" role="radio" aria-checked={f === x.id} title={x.hint} data-testid={`format-${x.id}`} className={`cx-mode${f === x.id ? ' on' : ''}`} onClick={() => { setF(x.id); saveFormat(id, x.id) }}>{x.label}</button>)}
    </div>
  )
}
