import React from 'react'

export function AgentTab(): React.JSX.Element {
  return (
    <div>
      <p className="powers-note">The Hub agent (Xomni Hub) is not built yet, so there is nothing to chat with here.</p>
      <p className="powers-hint">When it arrives you will write <code>@card-name</code> to send a question to a member card's own agent. It will reach only the cards you granted, at the level you granted, and every hop will appear in Activity.</p>
    </div>
  )
}
