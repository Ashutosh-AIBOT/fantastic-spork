import React from 'react'

const GETS: ReadonlyArray<{ icon: string; name: string; text: string }> = [
  { icon: '🙂', name: 'Profiles', text: 'Global, Individual and a read-only Observer, kept inside this working space.' },
  { icon: '🗂️', name: 'Cards', text: 'Project cards, each with its own dashboard, Slack, Teams, WhatsApp, session and data.' },
  { icon: '🧭', name: 'Domains', text: 'Group your cards by field of knowledge and filter them in one click.' },
  { icon: '🔒', name: 'Isolation', text: 'Nothing leaks between working spaces: profiles, cards and logs stay apart.' }
]

/** What a working space is and what you get inside it. Shown beside the name field, and on the welcome page. */
export function WorkspaceInfo(): React.JSX.Element {
  return (
    <div data-testid="workspace-info">
      <h4 className="s-e646fe45">What is a working space?</h4>
      <p className="s-cac8c974">The home of one company, client group or project area. It keeps your profiles and cards together, and apart from everything else.</p>
      <div className="s-ce41c582">WHAT YOU GET INSIDE</div>
      <ul className="s-2c996600">
        {GETS.map((g) => (
          <li key={g.name} className="u-bg-border s-d2da2fed">
            <span className="s-b39dc149" aria-hidden="true">{g.icon}</span>
            <span><b className="s-a5418807">{g.name}</b><small className="s-1af18264">{g.text}</small></span>
          </li>
        ))}
      </ul>
    </div>
  )
}
