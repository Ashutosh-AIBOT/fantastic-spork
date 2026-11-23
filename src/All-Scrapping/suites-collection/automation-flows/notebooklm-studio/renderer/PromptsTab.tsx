import React from 'react'
import { CHAT_PROMPTS, PROMPT_GROUPS, fillPrompt } from '../shared/prompts'
import type { Notebook } from '../shared/types'

/** Questions for the notebook's chat that give ready-to-use content (hooks, scripts, posts, plans), filled with the topic; copy one, paste it in the chat. */
export function PromptsTab({ nb }: { nb: Notebook }): React.JSX.Element {
  return (
    <>{PROMPT_GROUPS.map((g) => (
      <section key={g} className="nl-box" aria-label={g}><h3>{g}</h3>
        <ul className="nl-list">{CHAT_PROMPTS.filter((p) => p.group === g).map((p) => (
          <li key={p.id} className="nl-item" data-testid="chat-prompt"><div className="nl-row" style={{ justifyContent: 'space-between' }}><b>{p.label}</b><button type="button" className="nl-btn" onClick={() => void navigator.clipboard?.writeText(fillPrompt(p, nb.topic))}>Copy</button></div><span className="nl-empty">{fillPrompt(p, nb.topic)}</span></li>))}</ul></section>))}
    </>
  )
}
